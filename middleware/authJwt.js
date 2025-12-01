const jwt = require("jsonwebtoken");
const secretKey = "indie_secret_key";
const db = require("../models");
const { Router } = require("express");
const Usuario = db.usuario;


verifyToken = (req, res, next) => {
    let token = req.headers["authorization"];
    if (!token) {
        token = req.headers["x-access-token"];
    }
    if (!token) {
        return res.status(403).send({
            message: "Nenhum token foi fornecido!"
        });
    }
    if (token.startsWith("Bearer ")) {
        token = token.slice(7, token.length);
    }

    jwt.verify(token, secretKey, (err, decoded) => {
        if (err) {
            return res.status(401).send({
                message: "Não autorizado! Token inválido ou expirado."
            });
        }
        req.userId = decoded.id;
        next();
    });
};

const authJwt = {
    verifyToken: verifyToken,
    // (Adicionar outras funções aqui, como 'isAdmin')
};

module.exports = authJwt;