const express = require("express");
const bodyParser = require("body-parser");
const cors = require("cors");
const http = require("http"); 
const { Server } = require("socket.io");
const db = require("./models");

const app = express();

var corsOptions = {
    origin: "http://localhost:3000",
};
app.use(cors(corsOptions));
//parser de requisições com content type - application/json
app.use(express.json());
//parser de requisições com content type - application/x-www-form-urlencoded
// (forms enviando dados pelo método POST)

app.use(express.urlencoded({ extended: true }));

db.sequelize
    .sync({ alter: true })
    .then(() => {
        console.log("Synced db.");
    })
    .catch((err) => {
        console.log("Failed to sync db: " + err.message);
    });

app.get("/", function (req, res) {
    res.send("Desenvolvimento do TCC");
});


require("./routes/usuario" )(app);
require("./routes/projeto" )(app);
require("./routes/vaga" )(app);
require("./routes/amizade")(app);
require('./routes/mensagem')(app);
require('./routes/notificacao.js')(app);
app.use('/candidaturas', require('./routes/candidatura.js'));
require('./routes/busca.js')(app);

const server = http.createServer(app); // Cria servidor HTTP com o Express

const io = new Server(server, {
    cors: {
        origin: "http://localhost:3000", 
        methods: ["GET", "POST"]
    }
});

io.on("connection", (socket) => {
    console.log(`Usuário conectado: ${socket.id}`);

    // Evento: Usuário entra numa "sala" com seu próprio ID para receber mensagens privadas
    socket.on("entrar_chat", (usuarioId) => {
        socket.join(usuarioId); // Ex: O usuário 5 entra na sala "5"
        console.log(`Usuário ${usuarioId} entrou na sala pessoal.`);
    });

    // Evento: Enviar Mensagem
    socket.on("enviar_mensagem", async (dados) => {
        // dados = { remetenteId, destinatarioId, conteudo }
        
        // 1. Salvar no Banco (para histórico)
        const db = require("./models");
        try {
            await db.mensagem.create({
                remetenteId: dados.remetenteId,
                destinatarioId: dados.destinatarioId,
                conteudo: dados.conteudo
            });
        } catch (e) {
            console.error("Erro ao salvar msg:", e);
        }

        // 2. Enviar para o destinatário (se ele estiver online na sala dele)
        // Envia para a sala com o ID do destinatário
        socket.to(dados.destinatarioId).emit("receber_mensagem", dados);
        
        // (Opcional) Envia de volta para quem mandou para confirmar (ou o front já faz isso)
    });

    socket.on("disconnect", () => {
        console.log("Usuário desconectado", socket.id);
    });
});
db.sequelize.sync().then(() => {
    console.log("Banco de dados sincronizado");
});

const PORT = 8080;
server.listen(PORT, () => {
  console.log(`Servidor rodando na porta ${PORT}.`);
});
/*app.listen(8080, function (req, res) {
    console.log("App rodando na porta 8000");
});*/