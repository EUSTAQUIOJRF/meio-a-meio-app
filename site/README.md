# Site zeroazero.app.br
Páginas estáticas: `/` (apresentação), `/privacidade/` (política, URL exigida pelas lojas), `/entrar/?code=…` (convite que abre o app).
Publicar: Netlify > novo site a partir deste repositório, "Base directory" = `site`, sem comando de build.
Os arquivos de links universais (`.well-known/`) entram quando o app tiver identificadores definitivos (Team ID da Apple e assinatura Android).
