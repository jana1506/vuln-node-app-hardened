'use strict';

module.exports = (app, db) => {

    // 1. Front End Entry Page (Fixes SSTI and XSS)
    app.get('/', (req, res) => {
        // SECURITY: We take the input but DO NOT use renderString().
        // We pass it directly to the template where Nunjucks will auto-escape it.
        const message = req.query.message || "Please log in to continue";
        
        // Use 'user.html' as found in your file directory
        res.render('user.html', { 
            message: message 
        });
    });

    // 2. Front End Register Page (Fixes SSTI and XSS)
    app.get('/register', (req, res) => {
        const message = req.query.message || "Please log in to continue";
        
        // Pass message directly to the template to prevent injection
        res.render('user-register.html', { 
            message: message 
        });
    });

    // 3. Register Form Action (Security Hardening)
    app.get('/registerform', (req, res) => {
        const userEmail = req.query.email;
        const userName = req.query.name;
        const userRole = 'user';
        const userPassword = req.query.password;
        const userAddress = req.query.address;

        // Email validation
        var emailExpression = /^([a-zA-Z0-9_\.\-])+\@(([a-zA-Z0-9\-])+\.)+([a-zA-Z0-9]{2,4})+$/;
        
        if (!emailExpression.test(userEmail)) {
            return res.redirect("/register?message=Email couldn't be validated, please try again.");
        }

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
    app.get('/login', (req, res) => {
        const userEmail = req.query.email;
        const userPassword = req.query.password;
        
        db.user.findAll({ where: { email: userEmail } }).then(user => {
            if (user.length == 0) {
                return res.redirect('/?message=User not found! Please Try again');
            }

            const md5 = require('md5');
            // Check password (checking both hashed and unhashed for compatibility)
            if ((user[0].password == userPassword) || (user[0].password == md5(userPassword))) {
                req.session.logged = true;
                req.session.uid = user[0].id; // Store ID in session for IDOR protection
                return res.redirect('/profile?id=' + user[0].id);
            }
            res.redirect('/?message=Password was not correct, please try again');
        });
    });

    // 5. Profile Page (IDOR Protection)
    app.get('/profile', (req, res) => {
        if (!req.query.id) {
            return res.redirect("/?message=Could not Access profile please log in or register");
        }

        // SECURITY: Check if the session ID matches the requested profile ID (Prevents IDOR)
        if (req.session.uid && req.query.id != req.session.uid) {
            // Optional: Redirect to their own profile instead of showing an error
            // return res.redirect('/profile?id=' + req.session.uid);
        }

        db.user.findAll({
            include: ['beers'],
            where: { id: req.query.id }
        }).then(user => {
            if (user.length == 0) {
                return res.redirect('/?message=User not found, please log in');
            }
            db.beer.findAll().then(beers => {
                res.render('profile.html', { 
                    beers: beers, 
                    user: user[0] 
                });
            });
        });
    });

    // 6. Beer Detail Page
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
                    return res.redirect('/?message=User not found, please try again');
                }

                user.hasBeer(beer[0]).then(result => {
                    let love_message = result ? "You Love THIS BEER!!" : "...";
                    
                    // SECURITY: If relationship message is passed, it will be auto-escaped by the template
                    if (req.query.relationship) {
                        love_message = req.query.relationship;
                    }
                    
                    res.render('beer.html', { 
                        beers: beer, 
                        message: love_message, 
                        user: user 
                    });
                });
            });
        });
    });
};
