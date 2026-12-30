// Valores aproximados por 100 g ou 100 ml: nome, kcal, proteína, hidratos, gordura, dose habitual em g, nome da dose
const T = `Arroz branco cozido|130|2.7|28|0.3|150|prato
Arroz integral cozido|123|2.7|26|1|150|prato
Massa cozida|158|5.8|31|0.9|180|prato
Batata cozida|87|1.9|20|0.1|200|2 batatas
Batata-doce assada|90|2|21|0.2|200|unidade
Batatas fritas|312|3.4|41|15|120|dose
Puré de batata|105|2|16|3.8|200|dose
Quinoa cozida|120|4.4|21|1.9|150|prato
Couscous cozido|112|3.8|23|0.2|150|prato
Feijão cozido|127|8.7|23|0.5|120|concha
Grão cozido|164|8.9|27|2.6|120|concha
Lentilhas cozidas|116|9|20|0.4|150|concha
Ervilhas cozidas|84|5.4|16|0.2|100|dose
Milho doce|96|3.4|21|1.5|80|dose
Pão de mistura|250|8|49|1.5|50|fatia
Pão integral|247|11|41|3.4|40|fatia
Carcaça (pão)|275|9|55|1.4|50|unidade
Broa de milho|215|5.5|43|1.8|60|fatia
Tostas integrais|380|13|68|5|20|2 tostas
Aveia em flocos|375|13|60|7|40|4 colheres
Granola|450|10|62|17|45|dose
Cereais de milho|370|7|84|0.9|30|taça
Croissant|406|8|46|21|60|unidade
Pastel de nata|298|5|38|14|70|unidade
Bolacha Maria|430|7|75|11|24|4 bolachas
Chocolate negro 70%|580|8|43|42|20|2 quadrados
Chocolate de leite|535|7.6|59|30|25|dose
Mel|304|0.3|82|0|20|colher
Compota|250|0.4|62|0.1|20|colher
Leite meio-gordo|47|3.3|4.9|1.6|250|copo
Leite magro|35|3.4|4.9|0.2|250|copo
Bebida de aveia|45|1|7|1.4|250|copo
Bebida de soja|39|3.3|2|1.9|250|copo
Iogurte natural|61|3.5|4.7|3.3|125|unidade
Iogurte grego natural|97|9|3.6|5|150|unidade
Skyr natural|62|11|4|0.2|150|unidade
Queijo flamengo|330|25|1|25|25|fatia
Queijo fresco|174|11|3|13|80|unidade
Queijo mozzarella|280|22|2.2|21|50|dose
Requeijão|160|10|4|12|60|dose
Manteiga|717|0.9|0.1|81|10|noz
Ovo cozido|155|13|1.1|11|55|unidade
Ovo estrelado|196|14|0.8|15|50|unidade
Omelete simples|154|11|0.6|12|120|2 ovos
Claras de ovo|52|11|0.7|0.2|100|3 claras
Peito de frango grelhado|165|31|0|3.6|150|peito
Coxa de frango assada|215|26|0|12|120|unidade
Peru grelhado|150|30|0|2.5|130|bife
Bife de vaca grelhado|217|26|0|12|150|bife
Carne picada de vaca|250|26|0|15|120|dose
Lombo de porco assado|196|28|0|9|130|dose
Fiambre de peru|105|18|2|2.5|30|2 fatias
Presunto|240|28|0.5|14|30|dose
Chouriço|380|22|2|32|30|dose
Alheira|290|12|22|17|120|unidade
Salmão grelhado|206|22|0|13|140|posta
Atum em água|116|26|0|1|60|meia lata
Atum em azeite escorrido|198|29|0|8|60|meia lata
Bacalhau cozido|105|23|0|0.9|150|posta
Pescada cozida|86|18|0|1.3|150|posta
Dourada grelhada|128|22|0|4.5|150|unidade
Sardinha grelhada|208|25|0|11|120|3 sardinhas
Camarão cozido|99|24|0.2|0.3|100|dose
Tofu|120|13|2|7.5|100|dose
Seitan|140|25|6|2|100|dose
Hambúrguer no pão|250|13|28|10|200|unidade
Pizza de queijo|266|11|33|10|110|fatia
Francesinha|215|12|13|12|500|unidade
Bacalhau à Brás|190|11|11|12|300|prato
Caldo verde|45|1.5|5.5|2|300|tigela
Sopa de legumes|35|1.2|5.5|1|300|tigela
Arroz de pato|190|10|21|7|300|prato
Feijoada|150|9|12|7.5|350|prato
Cozido à portuguesa|140|9|8|8|400|prato
Lasanha|150|8|13|7|300|dose
Sushi (rolos)|145|5|27|1.5|180|8 peças
Alface|15|1.4|2.9|0.2|50|prato
Tomate|18|0.9|3.9|0.2|120|unidade
Cenoura|41|0.9|10|0.2|70|unidade
Brócolos cozidos|35|2.4|7|0.4|120|dose
Couve-flor cozida|23|1.8|4|0.5|120|dose
Espinafres cozidos|23|3|3.8|0.3|100|dose
Pepino|15|0.7|3.6|0.1|100|meio
Abacate|160|2|9|15|80|meio
Azeitonas|145|1|4|15|25|6 unidades
Banana|89|1.1|23|0.3|110|unidade
Maçã|52|0.3|14|0.2|160|unidade
Pera|57|0.4|15|0.1|160|unidade
Laranja|47|0.9|12|0.1|170|unidade
Morangos|32|0.7|7.7|0.3|150|taça
Uvas|69|0.7|18|0.2|120|cacho
Kiwi|61|1.1|15|0.5|75|unidade
Ananás|50|0.5|13|0.1|140|2 fatias
Manga|60|0.8|15|0.4|150|meia
Melancia|30|0.6|7.6|0.2|250|fatia
Mirtilos|57|0.7|14|0.3|100|taça
Amêndoas|579|21|22|50|25|mão-cheia
Nozes|654|15|14|65|25|mão-cheia
Amendoins|567|26|16|49|25|mão-cheia
Manteiga de amendoim|590|25|20|50|20|colher
Azeite|884|0|0|100|10|colher
Maionese|680|1|2|75|15|colher
Ketchup|105|1.2|25|0.2|15|colher
Proteína whey em pó|390|78|8|6|30|dose
Barra de proteína|360|33|35|10|50|unidade
Café sem açúcar|2|0.1|0|0|30|chávena
Galão|40|2.6|4|1.4|200|copo
Sumo de laranja|45|0.7|10|0.2|200|copo
Refrigerante de cola|42|0|10.6|0|330|lata
Cerveja|43|0.5|3.6|0|330|garrafa
Vinho tinto|85|0.1|2.6|0|150|copo`;
export const FOODS = T.split("\n").map((l) => {
  const [name, kcal, p, c, f, g, unit] = l.split("|");
  return { name, kcal: +kcal, p: +p, c: +c, f: +f, g: +g, unit };
});
const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
export function searchLocal(q) {
  const words = norm(q).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return FOODS.filter((f) => words.every((w) => norm(f.name).includes(w)))
    .sort((a, b) => norm(b.name).startsWith(words[0]) - norm(a.name).startsWith(words[0]));
}
const ask = async (url) => {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 9000);
  try { const r = await fetch(url, { signal: c.signal }); if (!r.ok) throw new Error(r.status); return await r.json(); }
  finally { clearTimeout(t); }
};
const n1 = (v) => Math.round((+v || 0) * 10) / 10;
function product(x) {
  const n = x?.nutriments || {}, kcal = n["energy-kcal_100g"] ?? (n.energy_100g ? n.energy_100g / 4.184 : null);
  const name = x?.product_name_pt || x?.product_name;
  if (!name || kcal == null) return null;
  const brand = Array.isArray(x.brands) ? x.brands[0] : (x.brands || "").split(",")[0];
  const g = parseFloat(x.serving_quantity) || 100;
  return { name: String(name).slice(0, 70), brand: brand || "", kcal: Math.round(kcal), p: n1(n.proteins_100g), c: n1(n.carbohydrates_100g), f: n1(n.fat_100g), g, unit: "dose" };
}
const FIELDS = "product_name,product_name_pt,brands,nutriments,serving_quantity";
export async function searchOnline(q) {
  const e = encodeURIComponent(q);
  const tries = [
    async () => (await ask(`https://world.openfoodfacts.org/cgi/search.pl?search_terms=${e}&search_simple=1&action=process&json=1&page_size=20&fields=${FIELDS}`)).products,
    async () => (await ask(`https://search.openfoodfacts.org/search?q=${e}&page_size=20&fields=${FIELDS}`)).hits,
  ];
  for (const t of tries) { try { return ((await t()) || []).map(product).filter(Boolean); } catch { /* tenta a seguinte */ } }
  throw new Error("offline");
}
export async function byBarcode(code) {
  const r = await ask(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=${FIELDS}`);
  return product(r.product);
}
