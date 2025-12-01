const db = require("../models");
const Projeto = db.projeto;
const Candidatura = db.candidatura;
const Usuario = db.usuario;
const Vaga = db.vaga;
const Notificacao = db.notificacao;
const Op = db.Sequelize.Op;

async function notificarCompativeis(vagasCriadas) {
  console.log("Iniciando notificações para", vagasCriadas.length, "vagas.");

  for (const vaga of vagasCriadas) {
    const tagBusca = vaga.vagatitulo;
    if (!tagBusca) continue;

    try {
      // Busca usuários que têm a tag da vaga
      const usuariosCompativeis = await Usuario.findAll({
        where: {
          usutags: { [Op.iLike]: `%${tagBusca}%` }
        }
      });

      if (usuariosCompativeis.length > 0) {
        const notificacoes = usuariosCompativeis.map(u => ({
          usuarioId: u.id,
          tipo: 'VAGA_COMPATIVEL',
          conteudo: `Nova vaga de ${tagBusca} no projeto!`,
          link: `/tela-proj/${vaga.projetoId}`,
          lida: false
        }));

        await Notificacao.bulkCreate(notificacoes);
        console.log(`Notificações criadas para ${tagBusca}`);
      }
    } catch (err) {
      console.error("Erro ao notificar:", err);
    }
  }
}
// Criar um novo projeto
exports.create = (req, res) => {
  if (!req.body.projtitulo && !req.body.ownerId) {
    res.status(400).send({
      message: "Título é obrigatório"
    });
    return;
  }

  const projeto = {
    projtitulo: req.body.projtitulo,
    projdesc: req.body.projdesc,
    projdatapublicacao: req.body.projdatapublicacao,
    projestagioatual: req.body.projestagioatual,
    projmodelonegocio: req.body.projmodelonegocio,
    projplataforma: req.body.projplataforma,
    ownerId: req.body.ownerId,
    projmedia: req.body.projmedia,
    projlinks: req.body.projlinks
  };

  Projeto.create(projeto)
    .then((novoProjeto) => {
      if (req.body.colaboradores && req.body.colaboradores.length > 0) {
        return novoProjeto.setColaboradores(req.body.colaboradores)
          .then(() => res.send(novoProjeto));
      }
      res.send(novoProjeto)
    })
    .catch((err) => {
      res.status(500).send({
        message: err.message || "Erro ao criar projeto",
      });
    });

};

// Buscar todos os projetos
exports.findAll = (req, res) => {
  const nome = req.query.nome;
  const condition = nome ? { projtitulo: { [Op.iLike]: `%${nome}%` } } : null;

  Projeto.findAll({
    where: condition,
    include: [
      { model: Usuario, as: "owner" },
      { model: Usuario, as: "colaboradores" },
      { model: Vaga }
    ]
  })
    .then((data) => res.send(data))
    .catch((err) =>
      res.status(500).send({
        message: err.message || "Erro ao buscar projetos",
      })
    );
};

// Buscar um único projeto por ID
exports.findOne = (req, res) => {
  const id = req.params.id;

  Projeto.findByPk(id, { include: [{ model: Usuario, as: "owner" }, { model: Usuario, as: "colaboradores" }, { model: Vaga }] })
    .then((data) => {
      if (data) {
        res.send(data);
      } else {
        res.status(404).send({
          message: `Não foi possível encontrar projeto com id ${id}`,
        });
      }
    })
    .catch((err) => {
      console.error("ERRO AO BUSCAR PROJETO:", err);
      res.status(500).send({
        message: err.message || `Erro ao buscar projeto com id ${id}`,
      });
    });
};

// Atualizar um projeto por ID
exports.update = async (req, res) => {
  const id = req.params.id;
  const userId = req.userId; // ID do Usuário logado (do middleware)

  try {
    await db.sequelize.transaction(async (t) => {
      const projeto = await Projeto.findOne({
        where: { id: id, ownerId: userId }
      }, { transaction: t });

      if (!projeto) {
        throw new Error("Projeto não encontrado ou você não tem permissão.");
      }

      await projeto.update({
        projtitulo: req.body.projtitulo,
        projdesc: req.body.projdesc,
        projestagioatual: req.body.projestagioatual,
        projmodelonegocio: req.body.projmodelonegocio,
        projplataforma: req.body.projplataforma,
        projmedia: req.body.projmedia,
        projlinks: req.body.projlinks
      }, { transaction: t });

      if (req.body.colaboradores) {
        await projeto.setColaboradores(req.body.colaboradores, { transaction: t });
      }
      if (req.body.vagas) {
        await Vaga.destroy({
          where: { projetoId: id }
        }, { transaction: t });

        if (req.body.vagas.length > 0) {

          const novasVagas = req.body.vagas.map(v => ({
            vagatitulo: v.vagatitulo,
            vagadesc: v.vagadesc,
            vagarequisitos: v.vagarequisitos,
            vagastatus: 'Aberta',
            projetoId: id
          }));
          const vagasCriadas = await Vaga.bulkCreate(novasVagas, { transaction: t });
          notificarCompativeis(vagasCriadas).catch(e => console.error("Erro assíncrono na notificação:", e));
        }
      }
    });

    res.send({ message: "Projeto atualizado com sucesso!" });

  } catch (err) {
    console.error("ERRO AO ATUALIZAR PROJETO:", err);
    res.status(500).send({
      message: err.message || "Erro ao atualizar o projeto."
    });
  }
};

// Deletar um projeto por ID
exports.delete = (req, res) => {
  const id = req.params.id;
  const userId = req.userId;

  Projeto.destroy({ where: { id: id, ownerId: userId } })
    .then((num) => {
      if (num == 1) {
        res.send({ message: "Projeto deletado com sucesso!" });
      } else {
        res.status(404).send({
          message: `Não foi possível deletar o projeto com id ${id}. Talvez o projeto não tenha sido encontrado`,
        });
      }
    })
    .catch((err) => {
      res.status(500).send({
        message: "Erro ao deletar projeto com id=" + id,
      });
    });
};

// Deletar todos os projetos
exports.deleteAll = (req, res) => {
  Projeto.destroy({
    where: {},
    truncate: false,
  })
    .then((nums) => {
      res.send({ message: `${nums} projetos foram deletados com sucesso` });
    })
    .catch((err) =>
      res.status(500).send({
        message: err.message || "Erro ao deletar projetos",
      })
    );
};

exports.findMine = (req, res) => {

  const ownerId = req.userId;
  if (!ownerId) {
    return res.status(403).send({
      message: "Erro de autenticação: ID do usuário não encontrado no token."
    });
  }

  Projeto.findAll({
    where: { ownerId: ownerId },
  })
    .then(data => {
      res.send(data);
    })
    .catch(err => {
      res.status(500).send({
        message: err.message || "Erro ao buscar os projetos."
      });
    });
};

exports.listarCandidatos = async (req, res) => {
    const projetoId = req.params.id;
    const userId = req.userId;

    try {
        console.log(`Buscando candidatos para o projeto ${projetoId}...`);

        // 1. Busca Vagas -> Candidatos (com os dados da tabela de junção 'Candidatura')
        const vagasComCandidatos = await Vaga.findAll({
            where: { projetoId: projetoId },
            include: [
              {
                model: Projeto, 
                as: 'projeto',
                attributes: ['id', 'projtitulo']
              },
              {
                model: Usuario,
                as: 'candidatos',
                through: {
                    model: db.candidatura,
                    attributes: ['status', 'createdAt', 'usuarioId', 'vagaId', 'mensagem'],
                    where: { status: 'pendente' }
                },
                attributes: ['id', 'usunome', 'usufoto']
              }
            ]
        });

        let listaFormatada = [];

        if (vagasComCandidatos) {
            vagasComCandidatos.forEach(vaga => {
                if (vaga.candidatos && vaga.candidatos.length > 0) {
                    vaga.candidatos.forEach(usuario => {

                        const juncao = usuario.candidatura || usuario.Candidatura || usuario.dataValues.candidatura;

                        if (juncao) {
                            listaFormatada.push({
                                id: `${vaga.id}-${usuario.id}`, 
                                vagaId: vaga.id,
                                usuarioId: usuario.id,
                                mensagem: juncao.mensagem,
                                createdAt: juncao.createdAt,
                                usuario: {
                                    id: usuario.id,
                                    usunome: usuario.usunome,
                                    usufoto: usuario.usufoto
                                },
                                vaga: {
                                    id: vaga.id,
                                    vagatitulo: vaga.vagatitulo,
                                    projeto: vaga.projeto
                                },
                                status: juncao.status
                            });
                        } else {
                            console.warn(`Aviso: Candidato encontrado sem dados de junção válidos (ID nulo). Usuario: ${usuario.id}`);
                        }
                    });
                }
            });
        }
        console.log("Candidatos encontrados:", listaFormatada.length);
        res.send(listaFormatada);

    } catch (err) {
        console.error("Erro CRÍTICO ao buscar candidatos:", err);
        res.status(500).send({ message: err.message || "Erro ao buscar candidatos." });
    }
};