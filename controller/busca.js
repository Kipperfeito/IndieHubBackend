const db = require("../models");
const { Op } = require("sequelize");

exports.buscarTudo = async (req, res) => {
    const termo = req.query.q; // O termo que vem da URL (?q=Unity)

    if (!termo || termo.length < 2) {
        return res.json([]); // Retorna vazio se digitou pouco
    }

    try {
        const termoBusca = `%${termo}%`; // Formato do SQL para "contém"

        // Executa as 3 consultas ao mesmo tempo
        const [usuarios, projetos, vagas] = await Promise.all([
            // 1. Busca Usuários (pelo nome)
            db.usuario.findAll({
                where: { usunome: { [Op.iLike]: termoBusca } },
                attributes: ['id', 'usunome', 'usufoto']
            }),

            // 2. Busca Projetos (pelo título ou descrição)
            db.projeto.findAll({
                where: {
                    [Op.or]: [
                        { projtitulo: { [Op.iLike]: termoBusca } },
                        { projdesc: { [Op.iLike]: termoBusca } }
                    ]
                },
                attributes: ['id', 'projtitulo', 'projdesc']
            }),

            // 3. Busca Vagas (pelo título OU pelos requisitos/tags)
            db.vaga.findAll({
                where: {
                    [Op.or]: [
                        { vagatitulo: { [Op.iLike]: termoBusca } },
                        { vagarequisitos: { [Op.iLike]: termoBusca } } // AQUI ELE ACHA 'C#', 'Unity', etc.
                    ]
                },
                include: [{ 
                    model: db.projeto, 
                    as: 'projeto',
                    attributes: ['id', 'projtitulo'] 
                }],
                attributes: ['id', 'vagatitulo', 'vagarequisitos']
            })
        ]);

        // Formata os resultados para o Frontend saber quem é quem
        const resultadosFormatados = [
            ...usuarios.map(u => ({ type: 'usuario', data: u })),
            ...projetos.map(p => ({ type: 'projeto', data: p })),
            ...vagas.map(v => ({ type: 'vaga', data: v }))
        ];

        res.json(resultadosFormatados);

    } catch (error) {
        console.error("Erro na busca global:", error);
        res.status(500).send({ message: "Erro ao realizar busca." });
    }
};