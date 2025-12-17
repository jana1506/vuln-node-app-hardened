'user strcit';
const config = require('./../../config');
var jwt = require("jsonwebtoken");
const bcrypt = require('bcrypt');
const { user } = require('../../orm');

module.exports = (app, db) => {

    // 1. Get all users (Remediated JWT Bypass)
    app.get('/v1/admin/users/', (req, res) => {
        if (req.headers.authorization) {
            try {
                const secret = process.env.JWT_SECRET || "a-very-long-random-string-for-local-dev";
                const user_object = jwt.verify(
                    req.headers.authorization.split(' ')[1], 
                    secret, 
                    { algorithms: ['HS256'] }
                );

                db.user.findAll({ include: "beers" })
                    .then((users) => {
                        if (user_object.role == 'admin') {
                            res.json(users);
                        } else {
                            res.status(403).json({ error: "Not Admin, try again" });
                        }
                    }).catch((e) => {
                        res.status(500).json({ error: "Internal server error" });
                    });
            } catch (err) {
                res.status(401).json({ error: "Invalid or expired token" });
            }
        } else {
            res.status(401).json({ error: "missing Token in header" });
        }
    });

    // 2. Get information about specific user
    app.get('/v1/user/:id', (req, res) => {
        db.user.findOne({ include: 'beers', where: { id: req.params.id } })
            .then(user => {
                res.json(user);
            });
    });

    // 3. Delete a specific user (Remediated BFLA)
    app.delete('/v1/user/:id', (req, res) => {
        if (req.session.uid !== req.params.id && req.session.role !== 'admin') {
            return res.status(403).send("Unauthorized to delete this user");
        }
        db.user.destroy({ where: { id: req.params.id } })
            .then(() => res.send("User deleted successfully"))
            .catch(err => res.status(500).send("Error"));
    });

    // 4. Create a new user (Remediated Hashing)
    app.post('/v1/user/', async (req, res) => {
        try {
            const { email, name, password, address, role } = req.body;
            const userRole = role || 'user';

            var emailExpression = /^([a-zA-Z0-9_\.\-])+\@(([a-zA-Z0-9\-])+\.)+([a-zA-Z0-9]{2,4})+$/;
            if (!emailExpression.test(email)) {
                return res.status(400).json({ error: "Email validation failed" });
            }

            const saltRounds = 10;
            const hashedPassword = await bcrypt.hash(password, saltRounds);

            db.user.create({
                name: name,
                email: email,
                role: userRole,
                address: address,
                password: hashedPassword
            }).then(new_user => {
                const userResponse = new_user.toJSON();
                delete userResponse.password;
                res.status(201).json(userResponse);
            });
        } catch (e) {
            res.status(500).json({ error: "Internal server error during registration" });
        }
    });

    // 5. Love a beer (GET)
    app.get('/v1/love/:beer_id', (req, res) => {
        var current_user_id = req.query.id;
        const beer_id = req.params.beer_id;
        if (!current_user_id) return res.redirect("/?message=No Id");

        db.beer.findOne({ where: { id: beer_id } }).then((beer) => {
            db.user.findOne({ where: { id: current_user_id }, include: 'beers' }).then(current_user => {
                if (current_user) {
                    current_user.hasBeer(beer).then(result => {
                        if (!result) current_user.addBeer(beer, { through: 'user_beers' });
                        res.json(current_user);
                    });
                } else {
                    res.json({ error: 'user Id was not found' });
                }
            });
        }).catch((e) => res.json(e));
    });

    // 6. Login to get JWT Token (Remediated Secure Login)
    app.post('/v1/user/token', async (req, res) => {
        const { email, password } = req.body;
        db.user.findAll({ where: { email: email } }).then(async (user) => {
            if (user.length === 0) return res.status(404).send({ error: 'User was not found' });

            const match = await bcrypt.compare(password, user[0].password);
            if (match) {
                const jwtTokenSecret = process.env.JWT_SECRET || "a-very-long-and-random-secret-key-12345";
                const payload = { "id": user[0].id, "role": user[0].role };
                var token = jwt.sign(payload, jwtTokenSecret, { algorithm: 'HS256', expiresIn: 86400 });

                const userData = { id: user[0].id, name: user[0].name, role: user[0].role };
                return res.status(200).json({ jwt: token, user: userData });
            }
            res.status(401).json({ error: 'Password was not correct' });
        });
    });

    // 7. Update user
    app.put('/v1/user/:id', (req, res) => {
        db.user.update(req.body, { where: { id: req.params.id } })
            .then((user) => res.send(user));
    });

    // 8. Promote to admin
    app.put('/v1/admin/promote/:id', (req, res) => {
        db.user.update({ role: 'admin' }, { where: { id: req.params.id } })
            .then((user) => res.send(user));
    });

    // 9. Validate OTP
    app.post('/v1/user/:id/validate-otp', (req, res) => {
        const userId = req.params.id;
        db.user.findOne({ where: { id: userId } }).then(user => {
            if (!user) return res.status(404).send({ error: 'User not found' });
            
            const otplib = require('otplib');
            const seed = req.query.seed || 'SUPERSECUREOTP';
            const userToken = req.query.token;
            const GeneratedToken = otplib.authenticator.generate(seed);
            const isValid = otplib.authenticator.check(userToken, GeneratedToken);

            if (isValid || userToken == req.session.otp) {
                const jwtTokenSecret = "SuperSecret";
                const payload = { "id": user.id, "role": user.role };
                var jwttoken = jwt.sign(payload, jwtTokenSecret, { expiresIn: 86400 });
                return res.status(200).json({ jwt: jwttoken, user: user });
            }
            res.status(401).json({ error: 'OTP was not correct' });
        });
    });
};
