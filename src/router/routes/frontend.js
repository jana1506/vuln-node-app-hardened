'use strict';

module.exports = (app, db) => {

    // 1. Front End Entry Page (Remediated SSTI/XSS)
    /**
     * GET /
     */
    app.get('/', (req, res) => {
        const message = req.query.message || "Please log in to continue";
        // Security: Avoid nunjucks.renderString(message) to prevent SSTI
        res.render('index.html', { message: message });
    });

    // 2. Front End Register Page
    /**
     * GET /register
     */
    app.get('/register', (req, res) => {
        const message = req.query.message || "Please register to continue";
        res.render('user-register.html', { message: message });
    });

    // 3. Register Form Action
    /**
     * GET /registerform
     */
    app.get('/registerform', (req, res) => {
        const userEmail = req.query.email;
        const userName = req.query.name;
        const userRole = 'user';
        const userPassword = req.query.password;
        const userAddress = req.query.address;

        var emailExpression = /^([a-zA-Z0-9_\.\-])+\@(([a-zA-Z0-9\-])+\.)+([a-zA-Z0-9]{2,4})+$/;
        
        if (!emailExpression.test(userEmail)) {
            return res.redirect("/register?message=Email couldn't be validated, please try again.");
        }

        // Using MD5 (Original code) - Note: In a real app, use bcrypt as we did in user.js
        const md5 = require('md5');
        db.user.create({
            name: userName,
            email: userEmail,
            role: userRole,
            address: userAddress,
            password: md5(userPassword)
        }).then(new_user => {
            res.redirect('/profile?id=' + new_user.id);
        }).catch((e) => {
            console.log(e);
            res.redirect('/?message=Error registering, please try again');
        });
    });

    // 4. Front End Login Action
    /**
     * GET /login
     */
    app.get('/login', (req, res) => {
        const userEmail = req.query.email;
        const userPassword = req.query.password;
        
        db.user.findAll({ where: { email: userEmail } }).then(user => {
            if (user.length == 0) {
                return res.redirect('/?message=User not found! Please Try again');
            }

            const md5 = require('md5');
            if ((user[0].password == userPassword) || (user[0].password == md5(userPassword))) {
                req.session.logged = true;
                req.session.uid = user[0].id; // Set session ID
                return res.redirect('/profile?id=' + user[0].id);
            }
            res.redirect('/?message=Password was not correct, please try again');
        });
    });

    // 5. Profile Page
    /**
     * GET /profile
     */
    app.get('/profile', (req, res) => {
        if (!req.query.id) {
            return res.redirect("/?message=Could not Access profile please log in or register");
        }

        db.user.findAll({
            include: ['beers'],
            where: { id: req.query.id }
        }).then(user => {
            if (user.length == 0) {
                return res.redirect('/?message=User not found, please log in');
            }
            db.beer.findAll().then(beers => {
                res.render('profile.html', { beers: beers, user: user[0] });
            });
        });
    });

    // 6. Beer Detail Page
    /**
     * GET /beer
     */
    app.get('/beer', (req, res) => {
        if (!req.query.id) {
            return res.redirect("/?message=Could not Access beer please try a different beer");
        }

        db.beer.findAll({
            include: ['users'],
            where: { id: req.query.id }
        }).then(beer => {
            if (beer.length == 0) {
                return res.redirect('/?message=Beer not found, please try again');
            }

            db.user.findOne({ where: { id: req.query.user } }).then(user => {
                if (!user) {
                    // Render even if user is not found, or redirect
                    return res.render('beer.html', { beers: beer, message: "Log in to love this beer", user: null });
                }

                user.hasBeer(beer[0]).then(result => {
                    let love_message = result ? "You Love THIS BEER!!" : "...";
                    if (req.query.relationship) {
                        love_message = req.query.relationship;
                    }
                    res.render('beer.html', { beers: beer, message: love_message, user: user });
                });
            });
        });
    });
};
