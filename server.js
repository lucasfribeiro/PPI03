const express = require("express");
const bodyParser = require("body-parser");
const session = require("express-session");
const fs = require("fs");

const app = express();
const port = 3000;

app.use(bodyParser.urlencoded({ extended: true }));

app.use(
  session({
    secret: "segredo-sessao",
    resave: false,
    saveUninitialized: false,
  })
);

const FILE = "data.json";
let fornecedores = [];

if (fs.existsSync(FILE)) {
  try {
    fornecedores = JSON.parse(fs.readFileSync(FILE, "utf8"));
  } catch (e) {
    fornecedores = [];
  }
}

function layout(req, titulo, conteudo) {
  const user = req.session.user ? `Logado como: ${req.session.user}` : "Não autenticado";

  return `
  <!DOCTYPE html>
  <html>
  <head>
    <title>${titulo}</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css" rel="stylesheet">
  </head>
  <body class="bg-light">

    <nav class="navbar navbar-expand-lg navbar-dark bg-dark mb-4">
      <div class="container-fluid">
        <div class="collapse navbar-collapse">
          <ul class="navbar-nav">
            <li class="nav-item"><a class="nav-link" href="/">Home</a></li>
            <li class="nav-item"><a class="nav-link" href="/fornecedor">Cadastrar fornecedor</a></li>
            <li class="nav-item"><a class="nav-link" href="/login">Login</a></li>
            <li class="nav-item"><a class="nav-link" href="/logout">Logout</a></li>
          </ul>
        </div>
        <span class="text-white">${user}</span>
      </div>
    </nav>

    <div class="container">
      ${conteudo}
    </div>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/js/bootstrap.bundle.min.js"></script>
  </body>
  </html>`;
}



app.get("/", (req, res) => {
  res.send(
    layout(
      req,
      "Home",
      `<h1>Bem-vindo ao cadastro de fornecedores</h1><p class="lead">Navegue pelo menu acima.</p>`
    )
  );
});

app.get("/login", (req, res) => {
  res.send(
    layout(
      req,
      "Login",
      `
      <h2>Login</h2>
      <form method="POST" class="mt-3" action="/login">
        <div class="mb-3">
          <label class="form-label">Usuário</label>
          <input name="user" class="form-control">
        </div>

        <div class="mb-3">
          <label class="form-label">Senha</label>
          <input type="password" name="pass" class="form-control">
        </div>

        <button class="btn btn-primary">Entrar</button>
      </form>
      `
    )
  );
});

app.post("/login", (req, res) => {
  const { user, pass } = req.body;

  if (user === "admin" && pass === "123") {
    req.session.user = user;
    return res.send(
      layout(
        req,
        "Login",
        `<div class="alert alert-success">Login efetuado com sucesso!</div>
         <a href="/" class="btn btn-secondary">Home</a>`
      )
    );
  }

  res.send(
    layout(
      req,
      "Falha ao realizar login",
      `<div class="alert alert-danger">Usuário ou senha inválidos.</div>
       <a class="btn btn-secondary" href="/login">Tentar novamente</a>`
    )
  );
});


app.get("/logout", (req, res) => {
  req.session.destroy(() => {
    res.send(
      layout(
        req,
        "Logout",
        `<div class="alert alert-info">Logout efetuado com sucesso!</div>
         <a href="/" class="btn btn-dark">Home</a>`
      )
    );
  });
});


app.get("/fornecedor", (req, res) => {
  const tabela = fornecedores
    .map(
      (f, i) => `
      <tr>
        <td>${i + 1}</td>
        <td>${f.cnpj}</td>
        <td>${f.razao}</td>
        <td>${f.nomeFantasia}</td>
        <td>${f.cidade} / ${f.uf}</td>
        <td>${f.email}</td>
      </tr>`
    )
    .join("");

  res.send(
    layout(
      req,
      "Fornecedor",
      `
      <h2>Cadastro de Fornecedor</h2>

      <form method="POST" action="/fornecedor/cadastrar" class="row g-3 mt-2 mb-4">

        <div class="col-md-4">
          <label class="form-label">CNPJ</label>
          <input name="cnpj" class="form-control">
        </div>
        
        <div class="col-md-8">
          <label class="form-label">Razão Social</label>
          <input name="razao" class="form-control">
        </div>

        <div class="col-md-6">
          <label class="form-label">Nome Fantasia</label>
          <input name="nomeFantasia" class="form-control">
        </div>

        <div class="col-md-6">
          <label class="form-label">Endereço</label>
          <input name="endereco" class="form-control">
        </div>

        <div class="col-md-4">
          <label class="form-label">Cidade</label>
          <input name="cidade" class="form-control">
        </div>

        <div class="col-md-2">
          <label class="form-label">UF</label>
          <input name="uf" class="form-control">
        </div>

        <div class="col-md-3">
          <label class="form-label">CEP</label>
          <input name="cep" class="form-control">
        </div>

        <div class="col-md-4">
          <label class="form-label">Email</label>
          <input name="email" class="form-control">
        </div>

        <div class="col-md-4">
          <label class="form-label">Telefone</label>
          <input name="telefone" class="form-control">
        </div>

        <div class="col-12 mt-3">
          <button class="btn btn-success">Cadastrar</button>
        </div>
      </form>

      <h3>Fornecedores cadastrados</h3>

      <table class="table table-striped mt-3">
        <thead>
          <tr>
            <th>#</th><th>CNPJ</th><th>Razão Social</th><th>Fantasia</th><th>Local</th><th>Email</th>
          </tr>
        </thead>
        <tbody>${tabela}</tbody>
      </table>
      `
    )
  );
});

app.post("/fornecedor/cadastrar", (req, res) => {
  const campos = ["cnpj","razao","nomeFantasia","endereco","cidade","uf","cep","email","telefone"];
  const erros = [];

  campos.forEach((c) => {
    if (!req.body[c] || req.body[c].trim() === "") erros.push(c);
  });

  if (erros.length > 0) {
    const lista = erros.map((e) => `<li>${e}</li>`).join("");

    return res.send(
      layout(
        req,
        "Erro no cadastro",
        `<div class="alert alert-danger">
          Preencha os campos obrigatórios:
          <ul>${lista}</ul>
        </div>
        <a href="/fornecedor" class="btn btn-secondary">Voltar</a>`
      )
    );
  }

  fornecedores.push(req.body);
  fs.writeFileSync(FILE, JSON.stringify(fornecedores, null, 2));

  res.send(
    layout(
      req,
      "Sucesso",
      `<div class="alert alert-success">Fornecedor cadastrado com sucesso!</div>
       <a href="/fornecedor" class="btn btn-primary">Voltar</a>`
    )
  );
});

app.listen(port, () => {
  console.log(`Servidor rodando: http://localhost:${port}`);
});
