module.exports = (app) => {
    const vaga = require("../controller/vaga.js");
    const authJwt = require("../middleware/authJwt.js");
    var router = require("express").Router();
  

    router.post("/", vaga.create);

    router.get("/", vaga.findAll);

    router.get("/gerenciar", [authJwt.verifyToken], vaga.listarMinhasVagas);

    router.get("/:id", vaga.findOne);

    router.put("/:id", vaga.update);

    router.delete("/:id", [authJwt.verifyToken], vaga.delete);

    // router.delete("/", vaga.deleteAll);

    router.post("/:id/candidatar", [authJwt.verifyToken], vaga.candidatar);
    
    app.use("/vagas", router);
  };
  