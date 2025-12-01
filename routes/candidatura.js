const candidaturas = require("../controller/candidatura.js");
const authJwt = require("../middleware/authJwt.js");
var router = require("express").Router();

router.put("/decidir", [authJwt.verifyToken], candidaturas.decidir);

module.exports = router;