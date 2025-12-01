const db = require("../models");
const Candidatura = db.candidatura;
const Projeto = db.projeto;
const Notificacao = db.notificacao;
const Usuario = db.usuario; 

// Aprovar ou Rejeitar candidatura
exports.decidir = async (req, res) => {
    console.log("Recebido no body:", req.body);
    const { status, vagaId, usuarioId } = req.body; 
    const userId = req.userId; 
    
    // Validação básica
    if (!vagaId || !usuarioId) {
        return res.status(400).send({ message: "Dados da candidatura incompletos (vagaId ou usuarioId faltando)." });
    }

    try {
        // 2. MUDANÇA: Usamos findOne com WHERE nas duas chaves (PK composta)
        const candidatura = await Candidatura.findOne({
            where: {
                vagaId: vagaId,
                usuarioId: usuarioId
            },
            include: [
                { 
                    model: db.vaga, 
                    as: 'vaga', 
                    include: [{ model: Projeto, as: 'projeto' }] 
                },
                { model: Usuario, as: 'usuario' } 
            ]
        });

        if (!candidatura) {
            return res.status(404).send({ message: "Candidatura não encontrada." });
        }

        // 3. Verifica se quem está decidindo é o DONO do projeto
        // Nota: Certifique-se que o include aninhado (vaga->projeto) está retornando corretamente o ownerId
        if (candidatura.vaga.projeto.ownerId !== userId) {
            return res.status(403).send({ message: "Você não tem permissão para decidir isso." });
        }

        // 4. Atualiza o status
        candidatura.status = status;
        await candidatura.save(); // O save() funciona perfeitamente aqui porque a instância já foi carregada

        // 5. Se APROVADO, adiciona como colaborador
        if (status === 'aprovado') {
            const projeto = candidatura.vaga.projeto;
            // Sequelize método mágico para N:N
            await projeto.addColaboradores(candidatura.usuarioId);
        }

        // 6. Notifica o candidato
        await Notificacao.create({
            usuarioId: candidatura.usuarioId,
            tipo: 'CANDIDATURA_DECISAO',
            conteudo: status === 'aprovado' 
                ? `Parabéns! Você foi aprovado para o projeto ${candidatura.vaga.projeto.projtitulo}!` 
                : `Sua candidatura para ${candidatura.vaga.projeto.projtitulo} não foi aceita.`,
            link: `/tela-proj/${candidatura.vaga.projetoId}`
        });

        res.send({ message: `Candidatura ${status} com sucesso!` });

    } catch (err) {
        console.error("Erro ao decidir candidatura:", err);
        res.status(500).send({ message: err.message });
    }
};