-- Opcional: cadastra três obras de exemplo. Apague-as pelo painel quando tiver obras reais.
insert into public.obras (codigo,titulo,artesao,material,local,resumo,historia,frase,foto,publicada,exemplo) values
('exemplo-passaro','Exemplo: o pássaro','Nome do artesão','Madeira','Sala 1','Texto de exemplo. Escreva aqui, em duas ou três frases, o que o visitante está vendo.','Este é um texto de exemplo. Conte como a obra foi feita e o que ela representa.','Que história este pássaro conta?','img/passaro.svg',true,true),
('exemplo-mandacaru','Exemplo: o mandacaru','Nome do artesão','Madeira','Sala 1','Texto de exemplo. Um bom resumo cabe na tela do celular.','Este é um texto de exemplo. Troque pelo relato do próprio artesão.','Escaneie e conheça esta obra!','img/mandacaru.svg',true,true),
('exemplo-casa','Exemplo: a casa','Nome do artesão','Madeira','Sala 2','Texto de exemplo. Diga quem fez, com que material e por quê.','Este é um texto de exemplo. Use frases curtas e dados confirmados pelo Centro.','Quem morava nesta casa?','img/casa.svg',true,true)
on conflict (codigo) do nothing;
