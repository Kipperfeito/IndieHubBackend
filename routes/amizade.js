module.exports = (app) => {
    const amizades = require("../controller/amizade.js");
    const authJwt = require("../middleware/authJwt.js");
    var router = require("express").Router();

    router.post("/solicitar", [authJwt.verifyToken], amizades.enviarSolicitacao);
    router.get("/pendentes", [authJwt.verifyToken], amizades.listarPendentes);
    router.put("/aceitar", [authJwt.verifyToken], amizades.aceitar);
    router.get("/", [authJwt.verifyToken], amizades.listarAmigos);
    router.get("/status/:id", [authJwt.verifyToken], amizades.verificarStatus);
    router.delete("/:id", [authJwt.verifyToken], amizades.remover);
    
    app.use("/amizades", router);
}