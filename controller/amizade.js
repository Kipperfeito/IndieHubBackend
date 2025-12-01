const db = require("../models");
const Usuario = db.usuario;
const Amizade = db.amizade;
const Op = db.Sequelize.Op;

// Enviar solicitação de amizade
exports.enviarSolicitacao = async (req, res) => {
    const solicitanteId = req.userId; // Do token
    const { amigoId } = req.body; // ID de quem vai receber

    if (solicitanteId == amigoId) {
        return res.status(400).send({ message: "Você não pode ser amigo de si mesmo!" });
    }

    try {
        // Verifica se já existe alguma relação (em qualquer direção)
        const existente = await Amizade.findOne({
            where: {
                [Op.or]: [
                    { usuarioId: solicitanteId, amigoId: amigoId },
                    { usuarioId: amigoId, amigoId: solicitanteId }
                ]
            }
        });

        if (existente) {
            if (existente.status === 'aceito') return res.status(400).send({ message: "Vocês já são amigos!" });
            if (existente.status === 'pendente') return res.status(400).send({ message: "Já existe uma solicitação pendente." });
        }

        await Amizade.create({
            usuarioId: solicitanteId,
            amigoId: amigoId,
            status: 'pendente'
        });

        res.send({ message: "Solicitação de amizade enviada!" });

    } catch (err) {
        res.status(500).send({ message: err.message });
    }
};

// Listar solicitações pendentes (que EU recebi)
exports.listarPendentes = async (req, res) => {
    const meuId = req.userId;
    
    try {
        // Busca na tabela Amizade onde EU sou o 'amigoId' (o alvo) e status é pendente
        const solicitacoes = await Amizade.findAll({
            where: { 
                amigoId: meuId, 
                status: 'pendente' 
            },
            include: [
                { 
                    model: Usuario,
                    as: 'solicitante', 
                    attributes: ['id', 'usunome', 'usufoto']
                } 
            ]
        });
        
        res.send(solicitacoes);
    } catch (err) {
        res.status(500).send({ message: err.message });
    }
};
exports.verificarStatus = async (req, res) => {
    const meuId = req.userId;
    const outroUsuarioId = req.params.id;

    try {
        const amizade = await Amizade.findOne({
            where: {
                [Op.or]: [
                    { usuarioId: meuId, amigoId: outroUsuarioId },
                    { usuarioId: outroUsuarioId, amigoId: meuId }
                ]
            }
        });

        if (!amizade) {
            return res.send({ status: 'none' });
        }

        let statusRetorno = amizade.status; // 'aceito' ou 'pendente'

        if (amizade.status === 'pendente') {
             if (amizade.usuarioId == meuId) {
                 statusRetorno = 'pendente'; // Eu enviei, estou aguardando (botão amarelo)
             } else {
                 statusRetorno = 'recebido'; // Eu recebi, preciso aceitar (novo estado!)
             }
        }

        res.send({ status: statusRetorno });

    } catch (err) {
        res.status(500).send({ message: err.message });
    }
};
// Aceitar amizade
exports.aceitar = async (req, res) => {
    const meuId = req.userId;
    const solicitanteId = req.body.idDoAmigo;

    try {
        const amizade = await Amizade.findOne({
            where: {
                usuarioId: solicitanteId, 
                amigoId: meuId,           
                status: 'pendente'
            }
        });

        if (!amizade) {
            return res.status(404).send({ message: "Solicitação não encontrada." });
        }
        amizade.status = 'aceito';
        await amizade.save();
        res.send({ message: "Agora vocês são amigos!" });
    } catch (err) {
        res.status(500).send({ message: err.message });
    }
};

// Listar meus amigos (confirmados)
exports.listarAmigos = async (req, res) => {
    const meuId = req.userId;

    try {
        // Busca onde eu sou usuarioId OU amigoId, e status é aceito
        const amizades = await Amizade.findAll({
            where: {
                [Op.or]: [
                    { usuarioId: meuId },
                    { amigoId: meuId }
                ],
                status: 'aceito'
            }
        });

        // Extrai apenas os IDs dos amigos
        const idsAmigos = amizades.map(a => a.usuarioId === meuId ? a.amigoId : a.usuarioId);

        // Busca os dados dos usuários
        const listaAmigos = await Usuario.findAll({
            where: {
                id: { [Op.in]: idsAmigos }
            },
            attributes: ['id', 'usunome', 'usufoto', 'usudisponibilidade'] 
        });

        res.send(listaAmigos);

    } catch (err) {
        res.status(500).send({ message: err.message });
    }
};
exports.remover = async (req, res) => {
    const meuId = req.userId;
    const amigoId = req.params.id; // ID do usuário alvo

    try {
        const resultado = await Amizade.destroy({
            where: {
                [Op.or]: [
                    { usuarioId: meuId, amigoId: amigoId },
                    { usuarioId: amigoId, amigoId: meuId }
                ]
            }
        });

        if (resultado) {
            res.send({ message: "Amizade/Solicitação removida." });
        } else {
            res.status(404).send({ message: "Relação não encontrada." });
        }
    } catch (err) {
        res.status(500).send({ message: err.message });
    }
};