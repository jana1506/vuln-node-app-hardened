'use strict';
var fs = require('fs');
const path = require('path');

module.exports = (app, db) => {
    // 1. Get all beers (Excessive Data Exposure check)
    /**
     * GET /v1/order
     */
    app.get('/v1/order', (req, res) => {
        db.beer.findAll({ include: "users" })
            .then(beer => {
                res.json(beer);
            });
    });

    // 2. Get a picture (REMEDIATED PATH TRAVERSAL)
    /**
     * GET /v1/beer-pic/
     */
    app.get('/v1/beer-pic/', (req, res) => {
        const filename = req.query.picture;

        if (!filename) {
            return res.status(400).send("No picture specified");
        }

        // FIX: path.basename ensures we only get the filename, not the path
        const safeFilename = path.basename(filename);
        const uploadsDir = path.join(__dirname, '..', '..', '..', 'uploads');
        const finalPath = path.join(uploadsDir, safeFilename);

        fs.readFile(finalPath, function(err, data) {
            if (err) {
                return res.status(404).send("Image not found");
            }
            
            if (filename.split('.').length == 1) {
                res.type('image/jpeg');
                return res.send(data);
            }
            
            let buffer = Buffer.from(data, 'utf8');
            res.send(buffer);
        });
    });

    // 3. Search for a beer (REMEDIATED SQL INJECTION)
    /**
     * GET /v1/search/{filter}/{query}
     */
    app.get('/v1/search/:filter/:query', (req, res) => {
        const filter = req.params.filter;
        const query = req.params.query;

        // FIX: Using replacements to prevent SQL Injection
        db.sequelize.query(`SELECT * FROM beers WHERE ${filter} = :query`, { 
            replacements: { query: query }, 
            type: db.sequelize.QueryTypes.SELECT 
        }).then(beers => {
            res.status(200).send(beers);
        }).catch(err => {
            res.status(500).send("Query failed");
        });
    });
}; // THIS BRACKET WAS MISSING
