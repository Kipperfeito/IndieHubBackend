module.exports = (app) => {
    const projeto = require("../controller/projeto.js");
    var router = require("express").Router();
    const authJwt = require('../middleware/authJwt.js')
    
    router.post("/", [authJwt.verifyToken], projeto.create);
    
    router.get("/", projeto.findAll);

    router.get("/:id", projeto.findOne);

    router.get("/:id/candidatos", [authJwt.verifyToken], projeto.listarCandidatos);

    router.put("/:id", [authJwt.verifyToken], projeto.update);

    router.delete("/:id", [authJwt.verifyToken], projeto.delete);

    router.delete("/", projeto.deleteAll);

    router.get("/meus-projetos", [authJwt.verifyToken], projeto.findMine);

    app.use("/projetos", router);
  };
  