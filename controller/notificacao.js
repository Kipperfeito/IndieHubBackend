const db = require("../models");
const Notificacao = db.notificacao;

// Listar notificações do usuário logado
exports.listarMinhas = async (req, res) => {
    try {
        const notificacoes = await Notificacao.findAll({
            where: { usuarioId: req.userId },
            order: [['createdAt', 'DESC']] // Mais recentes primeiro
        });
        res.send(notificacoes);
    } catch (err) {
        res.status(500).send({ message: err.message });
    }
};

// Marcar como lida
exports.marcarComoLida = async (req, res) => {
    try {
        await Notificacao.update({ lida: true }, {
            where: { id: req.params.id, usuarioId: req.userId }
        });
        res.send({ message: "Lida." });
    } catch (err) {
        res.status(500).send({ message: err.message });
    }
};

exports.deletar = async (req, res) => {
    try {
        await Notificacao.destroy({
            where: { id: req.params.id, usuarioId: req.userId }
        });
        res.send({ message: "Notificação removida." });
    } catch (err) {
        res.status(500).send({ message: err.message });
    }
};

exports.deletarTodos = async (req, res) => {
    try {
        // Debug: Vamos ver no terminal do servidor se o ID está chegando
        console.log(">>> ID do Usuário para limpar notificações:", req.userId);

        if (!req.userId) {
            throw new Error("Usuário não autenticado ou ID inválido.");
        }

        const resultado = await Notificacao.destroy({
            where: { 
                usuarioId: req.userId 
            }
        });

        console.log(">>> Quantidade deletada:", resultado);
        res.send({ message: "Notificações removidas." });

    } catch (err) {
        console.error("ERRO GRAVE AO DELETAR:", err); // Isso vai mostrar o erro real no seu terminal
        res.status(500).send({ message: err.message });
    }
}