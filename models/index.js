const config = require("../config/db.config.js");

const Sequelize = require("sequelize");
const sequelize = new Sequelize(
  config.DB,
  config.USER,
  config.PASSWORD,
  config
);
const db = {};

db.Sequelize = Sequelize;

db.sequelize = sequelize;

db.projeto = require("./projeto.js")(sequelize, Sequelize);
db.usuario = require("./usuario.js")(sequelize, Sequelize);
db.vaga = require("./vaga.js")(sequelize, Sequelize);
db.mensagem = require("./mensagem.js")(sequelize, Sequelize)
const Amizade = sequelize.define('amizade', {
    status: {
        type: Sequelize.STRING,
        defaultValue: 'pendente' // pendente, aceito, rejeitado
    }
});
db.amizade = Amizade;
db.candidatura = require("./candidatura.js")(sequelize, Sequelize);
db.notificacao = require("./notificacao.js")(sequelize, Sequelize);

//Relacionamento 1:*
db.usuario.hasMany(db.projeto, { foreignKey: "ownerId", as: "projetos" });
db.projeto.belongsTo(db.usuario, { foreignKey: "ownerId", as: "owner" });

// Colaboradores (N:N)
db.projeto.belongsToMany(db.usuario, {
  through: "usuario_projeto",
  foreignKey: "projetoId",
  otherKey: "usuarioId",
  as: "colaboradores"
});
db.usuario.belongsToMany(db.projeto, {
  through: "usuario_projeto",
  foreignKey: "usuarioId",
  otherKey: "projetoId",
  as: "projetosColaborando"
});

db.projeto.hasMany(db.vaga, {foreignKey: "projetoId", allowNull: false, onDelete: 'CASCADE'});
db.vaga.belongsTo(db.projeto, {foreignKey: "projetoId", allowNull: false});

db.usuario.belongsToMany(db.usuario, { 
    as: 'amigos', 
    through: Amizade, 
    foreignKey: 'usuarioId', 
    otherKey: 'amigoId'      
});
db.amizade.belongsTo(db.usuario, { foreignKey: 'usuarioId', as: 'solicitante' });
db.amizade.belongsTo(db.usuario, { foreignKey: 'amigoId', as: 'receptor' });

db.mensagem.belongsTo(db.usuario, {
    as: "remetente",
    foreignKey: "remetenteId"
});
db.usuario.hasMany(db.mensagem, {
    as: "mensagensEnviadas",
    foreignKey: "remetenteId"
});

db.mensagem.belongsTo(db.usuario, {
    as: "destinatario",
    foreignKey: "destinatarioId"
});
db.usuario.hasMany(db.mensagem, {
    as: "mensagensRecebidas",
    foreignKey: "destinatarioId"
});

db.vaga.belongsToMany(db.usuario, {
    through: db.candidatura,
    as: "candidatos",
    foreignKey: "vagaId"
});
db.usuario.belongsToMany(db.vaga, {
    through: db.candidatura,
    as: "vagasCandidatadas",
    foreignKey: "usuarioId"
});
db.candidatura.belongsTo(db.vaga, { foreignKey: 'vagaId', as: 'vaga' });
db.candidatura.belongsTo(db.usuario, { foreignKey: 'usuarioId', as: 'usuario' });
// --- RELAÇÕES DE NOTIFICAÇÃO ---
db.usuario.hasMany(db.notificacao, {
    as: "notificacoes",
    foreignKey: "usuarioId",
    onDelete: 'CASCADE'
});
db.notificacao.belongsTo(db.usuario, {
    foreignKey: "usuarioId",
    as: "usuario"
});

module.exports = db;