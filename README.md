# ObedePlay

Aplicativo desktop para salvar vídeos do YouTube em **MP4** ou extrair o áudio em **MP3**. Desenvolvido com Electron, com interface em português e identidade visual azul e dourado da Obede Systems.

## Funcionalidades

- Analisa vídeos e Shorts e exibe título, canal, duração e capa.
- Permite escolher a resolução disponível para MP4 ou a qualidade de conversão para MP3 (128, 192, 256 ou 320 kbps).
- Salva na pasta escolhida, acompanha o progresso e permite cancelar o download.
- Usa `yt-dlp` e FFmpeg para obter e processar os arquivos.

> A qualidade selecionada para MP3 define a codificação final; ela não aumenta a qualidade do áudio original disponibilizado pelo YouTube.

## Requisitos

- Node.js 20 ou superior e npm
- Python 3.10 ou superior, disponível pelo comando `python`
- `yt-dlp` instalado no mesmo Python
- Conexão com a internet

O FFmpeg é fornecido pela dependência `ffmpeg-static` durante a instalação.

## Instalação e execução

```bash
git clone https://github.com/GilmarWeimar/obede-play.git
cd obede-play
python -m pip install yt-dlp
npm install
npm start
```

No aplicativo, cole o link, clique em **Analisar vídeo**, selecione **MP4** ou **MP3**, escolha a qualidade e a pasta de destino e inicie o download.

Para conferir a sintaxe JavaScript:

```bash
npm run check
```

## Tecnologias

Electron · JavaScript · HTML · CSS · Python (`yt-dlp`) · FFmpeg

## Estrutura

```text
src/
├── main.js                 # Janela e comunicação com o sistema
├── preload.js              # API exposta à interface
├── renderer/               # Interface, estilos e interações
└── services/downloader.js  # Análise e download via yt-dlp
```

## Uso responsável

Baixe apenas conteúdo próprio, em domínio público ou para o qual você tenha autorização. Respeite os direitos autorais e os termos das plataformas utilizadas.

## Licença

Este repositório não possui uma licença de uso definida.
