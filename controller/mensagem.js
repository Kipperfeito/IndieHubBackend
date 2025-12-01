const db = require("../models");
const Mensagem = db.mensagem;
const Op = db.Sequelize.Op;

// Buscar conversa entre dois usuários
exports.obterConversa = async (req, res) => {
    const meuId = req.userId;
    const amigoId = req.params.amigoId;

    try {
        const mensagens = await Mensagem.findAll({
            where: {
                [Op.or]: [
                    { remetenteId: meuId, destinatarioId: amigoId }, // Eu enviei
                    { remetenteId: amigoId, destinatarioId: meuId }  // Ele enviou
                ]
            },
            order: [['createdAt', 'ASC']] // Mais antigas primeiro
        });

        res.send(mensagens);
    } catch (err) {
        console.error("Erro ao buscar mensagens:", err);
        res.status(500).send({ message: err.message });
    }
};