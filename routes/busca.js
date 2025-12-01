module.exports = (app) => {
    const buscaController = require("../controller/busca"); 
    var router = require("express").Router();

    router.get('/search', buscaController.buscarTudo)
    
    app.use("/api", router);
}