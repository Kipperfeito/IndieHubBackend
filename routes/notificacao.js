module.exports = (app) => {
    const notificacoes = require("../controller/notificacao.js");
    const authJwt = require("../middleware/authJwt.js");
    var router = require("express").Router();

    router.get("/", [authJwt.verifyToken], notificacoes.listarMinhas);
    router.put("/:id/lida", [authJwt.verifyToken], notificacoes.marcarComoLida);
    router.delete("/limpar", [authJwt.verifyToken], notificacoes.deletarTodos);
    router.delete("/:id", [authJwt.verifyToken], notificacoes.deletar);
    
    app.use('/notificacoes', router)
}