module.exports = (sequelize, Sequelize) => {
    const Projeto = sequelize.define(
      "projeto",
      {
        projtitulo: { type: Sequelize.STRING },
        projdesc: { type: Sequelize.TEXT },
        projdatapublicacao: { type: Sequelize.DATEONLY },
        projestagioatual: { type: Sequelize.STRING },
        projmodelonegocio: { type: Sequelize.STRING },
        projplataforma: { type: Sequelize.STRING },
        projmedia: { type: Sequelize.JSON, defaultValue: [] },
        projlinks: { type: Sequelize.JSON, defaultValue: [] },
        ownerId: { type: Sequelize.INTEGER }
      },
      { freezeTableName: true }
    );
    return Projeto;
  };