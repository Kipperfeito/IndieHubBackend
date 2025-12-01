const db = require("../models");
const Vaga = db.vaga;
const Usuario = db.usuario;
const Projeto = db.projeto;
const Candidatura = db.candidatura;
const Notificacao = db.notificacao;
const Op = db.Sequelize.Op;

// Criar uma nova vaga
exports.create = (req, res) => {
  if (!req.body.vagatitulo) {
    res.status(400).send({
      message: "Título é obrigatório"
    });
    return;
  }

  const vaga = {
    vagatitulo: req.body.vagatitulo,
    vagadesc: req.body.vagadesc,
    vagarequisitos: req.body.vagarequisitos,
    vagastatus: req.body.vagastatus,
    projetoId: req.body.projetoId
  };

  Vaga.create(vaga)
    .then((data) => res.send(data))
    .catch((err) => {
      res.status(500).send({
        message: err.message || "Erro ao criar vaga",
      });
    });
};

// Buscar todos as vagas
exports.findAll = (req, res) => {
  const nome = req.query.nome;
  const condition = nome ? { vagatitulo: { [Op.iLike]: `%${nome}%` } } : null;

  Vaga.findAll({ where: condition })
    .then((data) => res.send(data))
    .catch((err) =>
      res.status(500).send({
        message: err.message || "Erro ao buscar vagas",
      })
    );
};

// Buscar um único projeto por ID
exports.findOne = (req, res) => {
  const id = req.params.id;

  Vaga.findByPk(id)
    .then((data) => {
      if (data) {
        res.send(data);
      } else {
        res.status(404).send({
          message: `Não foi possível encontrar vaga com id ${id}`,
        });
      }
    })
    .catch((err) => {
      res.status(500).send({
        message: err.message || `Erro ao buscar vaga com id ${id}`,
      });
    });
};

// Atualizar uma vaga por ID
exports.update = (req, res) => {
  const id = req.params.id;

  Vaga.update(req.body, {
    where: { id: id },
  })
    .then((num) => {
      if (num == 1) {
        res.send({ message: "Vaga atualizado com sucesso" });
      } else {
        res.send({
          message: `Não foi possível atualizar a vaga com id ${id}. Talvez a vaga não tenha sido encontrado ou req.body esteja vazio`,
        });
      }
    })
    .catch((err) => {
      res.status(500).send({
        message: err.message || `Erro ao atualizar a vaga com id ${id}`,
      });
    });
};

exports.delete = async (req, res) => {
  const id = req.params.id;
  const userId = req.userId;
 try {
        const vaga = await Vaga.findByPk(id, {
            include: [{ model: Projeto, as: 'projeto' }]
        });
        if (!vaga) {
            return res.status(404).send({ message: "Vaga não encontrada." });
        }
        console.log("---------------- DEBUG EXCLUSÃO ----------------");
        console.log("ID da Vaga:", vaga.id);
        console.log("Quem está tentando excluir (Token):", userId, typeof userId);
        console.log("Quem é o dono do projeto (Banco):", vaga.projeto.ownerId, typeof vaga.projeto.ownerId);
        console.log("------------------------------------------------");
        
        if (vaga.projeto.ownerId !== userId) {
            return res.status(403).send({ 
                message: "Acesso negado. Você só pode excluir vagas dos seus próprios projetos." 
            });
        }
        await vaga.destroy();

        res.send({ message: "Vaga deletada com sucesso!" });

    } catch (err) {
        console.error("Erro ao deletar vaga:", err);
        res.status(500).send({
            message: "Erro ao deletar vaga com id=" + id
        });
    }
};

// exports.deleteAll = (req, res) => {
//   Vaga.destroy({
//     where: {},
//     truncate: false,
//   })
//     .then((nums) => {
//       res.send({ message: `${nums} vagas foram deletadas com sucesso` });
//     })
//     .catch((err) =>
//       res.status(500).send({
//         message: err.message || "Erro ao deletar vagas",
//       })
//     );
// };

exports.candidatar = async (req, res) => {
    const usuarioId = req.userId;
    const vagaId = req.params.id;
    const {mensagem} = req.body
    try {
        // 1. Verifica se a vaga existe
        const vaga = await Vaga.findByPk(vagaId, {
             include: [{ model: Projeto, as: 'projeto' }] // Inclui o projeto para saber quem é o dono
        });
        
        if (!vaga) return res.status(404).send({ message: "Vaga não encontrada." });

        // 2. Verifica se já se candidatou
        const existe = await Candidatura.findOne({
            where: { usuarioId: usuarioId, vagaId: vagaId }
        });
        if (existe) return res.status(400).send({ message: "Você já se candidatou para esta vaga." });

        // 3. Cria a candidatura
        await Candidatura.create({
            usuarioId: usuarioId,
            vagaId: vagaId,
            status: 'pendente',
            mensagem: mensagem || null
        });

        // 4. CRIA NOTIFICAÇÃO PARA O DONO DO PROJETO
        // (O dono do projeto precisa saber que alguém se candidatou)
        await Notificacao.create({
            usuarioId: vaga.projeto.ownerId, // ID do dono do projeto
            tipo: 'CANDIDATURA_RECEBIDA',
            conteudo: `Nova candidatura para a vaga de ${vaga.vagatitulo} no projeto ${vaga.projeto.projtitulo}.`,
            link: `/tela-proj/${vaga.projeto.id}` // Link para ver o projeto/vaga
        });

        res.send({ message: "Candidatura enviada com sucesso!" });

    } catch (err) {
        res.status(500).send({ message: err.message });
    }
};

exports.listarMinhasVagas = async (req, res) => {
    const userId = req.userId; // O ID do usuário logado vindo do token

    try {
        const vagas = await Vaga.findAll({
            // ORDENAR: As mais recentes primeiro
            order: [['createdAt', 'DESC']],
            include: [
                {
                    model: Projeto,
                    as: 'projeto',
                    // FILTRO CRUCIAL: Só vagas de projetos que EU sou dono
                    where: { ownerId: userId },
                    attributes: ['id', 'projtitulo'] // Só precisamos do título e ID
                },
                {
                    model: Usuario,
                    as: 'candidatos',
                    // Trazemos apenas o necessário para contar/mostrar notificação
                    attributes: ['id', 'usunome', 'usufoto'],
                    through: {
                        model: db.candidatura,
                        where: { status: 'pendente' }, // Só queremos ver quem está pendente de aprovação
                        attributes: ['status', 'mensagem', 'createdAt']
                    },
                    required: false // Traz a vaga mesmo se NÃO tiver candidatos
                }
            ]
        });

        res.send(vagas);
    } catch (err) {
        console.error("Erro ao listar minhas vagas:", err);
        res.status(500).send({ message: "Erro ao buscar suas vagas." });
    }
};