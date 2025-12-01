module.exports = (sequelize, Sequelize) => {
    const Mensagem = sequelize.define("mensagem", {
      conteudo: {
        type: Sequelize.TEXT, 
        allowNull: false
      },
      lida: {
        type: Sequelize.BOOLEAN,
        defaultValue: false
      }
    });
  
    return Mensagem;
  };