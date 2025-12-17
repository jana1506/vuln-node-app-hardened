'use strict';

module.exports = (app, db) => {

    // 1. Get System/ warehouse information (REMEDIATED RCE)
    /**
     * GET /v1/status/{brand}
     */
    app.get('/v1/status/:brand', (req, res) => {
        try {
            const brand = req.params.brand;
            // Input Validation: Only allow alphanumeric characters
            if (!/^[a-zA-Z0-9]+$/.test(brand)) {
                return res.status(400).send("Invalid input");
            }

            const { execFile } = require('child_process');
            // Use execFile - it prevents shell injection by not using a shell
            execFile('curl', ['https://letmegooglethat.com/?q=' + brand], (error, stdout) => {
                if (error) return res.status(500).send("Error");
                res.send(stdout);
            });
        } catch (e) {
            res.status(500).send("Internal Server Error");
        }
    });

    // 2. Redirect user (REMEDIATED OPEN REDIRECT)
    /**
     * GET /v1/redirect/
     */
    app.get('/v1/redirect/', (req, res) => {
        var url = req.query.url;
        console.log("Redirecting to:", url);

        // Only allow internal redirects (starting with /) to prevent Open Redirect
        if (url && url.startsWith('/') && !url.startsWith('//')) {
            res.redirect(url);
        } else {
            res.status(400).send("External redirects forbidden for security reasons.");
        }
    });

    // 3. Initialize list of beers (REMEDIATED DESERIALIZATION)
    /**
     * POST /v1/init/
     */
    app.post('/v1/init', (req, res) => {
        try {
            const body = req.body.object;
            // Use JSON.parse instead of the dangerous serialize.unserialize
            var deser = JSON.parse(body);
            console.log(deser);
            res.send("System initialized safely.");
        } catch (e) {
            res.status(400).send("Invalid input format. Use JSON.");
        }
    });

    // 4. Perform a test on an endpoint (SSRF)
    /**
     * GET /v1/test/
     */
    app.get('/v1/test/', (req, res) => {
        var requests = require('axios');
        var url = req.query.url;
        
        if (url) {
            requests.get(url)
                .then(Ares => {
                    res.json({ response: Ares.status });
                    console.log(`statusCode: ${Ares.status}`);
                })
                .catch(error => {
                    console.error(error);
                    res.json({ response: "Error reaching destination" });
                });
        } else {
            res.json({ error: "No url provided" });
        }
    });
};
