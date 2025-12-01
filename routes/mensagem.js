module.exports = (app) => {
    const mensagens = require("../controller/mensagem.js");
    const authJwt = require("../middleware/authJwt.js");
    var router = require("express").Router();

    router.get("/:amigoId", [authJwt.verifyToken], mensagens.obterConversa);

    app.use('/mensagens', router)
}