# Estante

Jogo de organizar livros numa biblioteca de castelo: eles começam espalhados no tapete e você guarda cada um nas prateleiras.
Os pontos vêm de guardar todos e de manter juntos os livros do mesmo tamanho, cor, autor e editora.

Para jogar:
- V1, vista de cima: https://marcosavoliveira.github.io/estante/
- V2, em primeira pessoa numa biblioteca 3D: https://marcosavoliveira.github.io/estante/v2/

- Manual para jogar no celular: https://marcosavoliveira.github.io/estante/manual/

As duas versões usam o mesmo `livros.csv`. Cada uma guarda o próprio progresso.

## Seus livros

Edite o arquivo `livros.csv` aqui no GitHub (abra o arquivo e toque no lápis). Ele vira o nível **Minha estante**, igual em todo aparelho.

Colunas (só `titulo` é obrigatória; as outras podem ficar vazias):

| coluna | o que vai |
|---|---|
| titulo | nome do livro |
| autor | nome do autor |
| editora | nome da editora |
| paginas | número de páginas (define a grossura) |
| altura | P, M ou G |
| cor | cor da lombada: vermelho, laranja, amarelo, verde, azul, roxo, rosa, marrom, preto, branco, cinza, ou um código como #1f4a8a |
| capa, contracapa, lombada | nome do arquivo de imagem na pasta `imagens` |

Se um texto tiver vírgula, coloque-o entre aspas: `"Mar, céu e terra"`.
Depois de salvar, o site atualiza em um ou dois minutos.

Também dá para carregar livros pela tela, em **Meus livros** (colar linhas, CSV ou SQLite), mas esses ficam só no navegador daquele aparelho.
