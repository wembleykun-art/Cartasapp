import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Animated,
  Alert,
} from "react-native";
import * as Clipboard from "expo-clipboard";

/* ================= BARALHOS ================= */
const CIGANO = [
  "O Cavaleiro","O Trevo","O Navio","A Casa","A Árvore","As Nuvens",
  "A Cobra","O Caixão","O Buquê","A Foice","O Chicote","Os Pássaros",
  "A Criança","A Raposa","O Urso","As Estrelas","A Cegonha","O Cão",
  "A Torre","O Jardim","A Montanha","Os Caminhos","Os Ratos","O Coração",
  "O Anel","O Livro","A Carta","O Homem","A Mulher","Os Lírios",
  "O Sol","A Lua","A Chave","Os Peixes","A Âncora","A Cruz",
];

const TARO_MAIORES = [
  "O Louco","O Mago","A Sacerdotisa","A Imperatriz","O Imperador",
  "O Hierofante","Os Enamorados","O Carro","A Justiça","O Eremita",
  "A Roda da Fortuna","A Força","O Enforcado","A Morte","A Temperança",
  "O Diabo","A Torre","A Estrela","A Lua","O Sol","O Julgamento","O Mundo"
];

const NAIPES = ["Paus", "Copas", "Espadas", "Ouros"];
const VALORES = ["Ás","Dois","Três","Quatro","Cinco","Seis","Sete","Oito","Nove","Dez","Valete","Cavaleiro","Rainha","Rei"];

const TARO_MENORES = NAIPES.flatMap((naipe) => VALORES.map((v) => `${v} de ${naipe}`));
const TARO = [...TARO_MAIORES, ...TARO_MENORES];

/* ================= UTIL ================= */
function embaralhar(array) {
  const a = [...array];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ================= CARTA ================= */
function Carta({ carta, onVirar }) {
  const anim = useRef(new Animated.Value(carta.revelada ? 180 : 0)).current;

  useEffect(() => {
    Animated.timing(anim, {
      toValue: carta.revelada ? 180 : 0,
      duration: 400,
      useNativeDriver: true,
    }).start();
  }, [carta.revelada]);

  const versoRot = anim.interpolate({ inputRange: [0, 180], outputRange: ["0deg", "180deg"] });
  const frenteRot = anim.interpolate({ inputRange: [0, 180], outputRange: ["180deg", "360deg"] });

  const estilo = carta.tipo === "taro" ? stylesTaro : stylesCigano;

  return (
    <TouchableOpacity onPress={onVirar} activeOpacity={0.9}>
      <View style={styles.cartaContainer}>
        <Animated.View style={[styles.carta, estilo.verso, { transform: [{ perspective: 800 }, { rotateY: versoRot }] }]}>
          <Text style={styles.nome}>🂠</Text>
        </Animated.View>

        <Animated.View style={[styles.carta, estilo.frente, styles.cartaFrente, { transform: [{ perspective: 800 }, { rotateY: frenteRot }] }]}>
          <Text style={styles.numero}>{carta.numero}</Text>
          <Text style={styles.nome}>{carta.nome}</Text>
        </Animated.View>
      </View>
    </TouchableOpacity>
  );
}

/* ================= APP ================= */
export default function App() {
  const [mesa, setMesa] = useState([]);
  const [deckCigano, setDeckCigano] = useState([]);
  const [deckTaro, setDeckTaro] = useState([]);

  const [auto, setAuto] = useState(false);
  const [autoCount, setAutoCount] = useState(5);
  const [menuOpen, setMenuOpen] = useState(false);

  const [repetir, setRepetir] = useState(false);
  const [sorteioMode, setSorteioMode] = useState("sequencial"); // sequencial | aleatorio

  const baseCigano = CIGANO.map((n, i) => ({ nome: n, numero: i + 1, tipo: "cigano" }));
  const baseTaro = TARO.map((n, i) => ({ nome: n, numero: i + 1, tipo: "taro" }));

  useEffect(() => {
    resetarDecks();
  }, []);

  const resetarDecks = () => {
    setDeckCigano(embaralhar([...baseCigano]));
    setDeckTaro(embaralhar([...baseTaro]));
  };

  const resetar = () => {
    setMesa([]);
    resetarDecks();
  };

  const puxar = (currentDeck, setDeckFn, tipo) => {
    const base = tipo === "cigano" ? baseCigano : baseTaro;
    const quantidade = auto ? autoCount : 1;
    const novasCartas = [];
    let deckAtualizado = [...currentDeck];

    for (let i = 0; i < quantidade; i++) {
      let carta;

      if (repetir) {
        if (sorteioMode === "sequencial") {
          // Ciclo contínuo da ordem embaralhada
          if (deckAtualizado.length === 0) deckAtualizado = embaralhar([...base]);
          carta = deckAtualizado[0];
          deckAtualizado = deckAtualizado.slice(1);
        } else {
          // Aleatório total (com repetição)
          const idx = Math.floor(Math.random() * base.length);
          carta = { ...base[idx] };
        }
      } else {
        // Sem repetição
        if (deckAtualizado.length === 0) break;

        if (sorteioMode === "aleatorio") {
          const idx = Math.floor(Math.random() * deckAtualizado.length);
          carta = deckAtualizado[idx];
          deckAtualizado = deckAtualizado.filter((_, index) => index !== idx);
        } else {
          carta = deckAtualizado[0];
          deckAtualizado = deckAtualizado.slice(1);
        }
      }

      novasCartas.push({
        ...carta,
        id: Date.now() + Math.random(),
        revelada: false,
      });
    }

    setMesa((prev) => [...prev, ...novasCartas]);
    setDeckFn(deckAtualizado);
  };

  const virar = (id) => {
    setMesa((m) => m.map((c) => (c.id === id ? { ...c, revelada: !c.revelada } : c)));
  };

  const copiar = async (tipo) => {
    const texto = mesa
      .filter((c) => c.tipo === tipo)
      .map((c) => `${c.numero} - ${c.nome}`)
      .join("\n");

    if (!texto) return Alert.alert("Nada para copiar");
    await Clipboard.setStringAsync(texto);
    Alert.alert("✅ Copiado!");
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#dcfce7" }}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.titulo}>Leitura de Cartas</Text>
        <View style={styles.mesa}>
          {mesa.map((c) => (
            <Carta key={c.id} carta={c} onVirar={() => virar(c.id)} />
          ))}
        </View>
      </ScrollView>

      {/* Barra Inferior */}
      <View style={styles.barraInferior}>
        <Text style={styles.contador}>Cartas: {mesa.length}</Text>

        <TouchableOpacity style={styles.reset} onPress={resetar}>
          <Text style={styles.botaoTexto}>Reset</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.deckCigano} onPress={() => puxar(deckCigano, setDeckCigano, "cigano")}>
          <Text style={styles.botaoTexto}>Cigano</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.copy} onPress={() => copiar("cigano")}>
          <Text>📋</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.deckTaro} onPress={() => puxar(deckTaro, setDeckTaro, "taro")}>
          <Text style={styles.botaoTexto}>Tarô</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.copy} onPress={() => copiar("taro")}>
          <Text>📋</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.menuBtn} onPress={() => setMenuOpen(!menuOpen)}>
          <Text>☰</Text>
        </TouchableOpacity>
      </View>

      {/* MENU */}
      {menuOpen && (
        <View style={styles.menu}>
          <Text style={{ fontWeight: "bold", marginBottom: 10 }}>⚙️ Configurações</Text>

          <TouchableOpacity onPress={() => setRepetir(!repetir)}>
            <Text>{repetir ? "☑" : "☐"} Repetição de Cartas</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => 
            setSorteioMode(sorteioMode === "sequencial" ? "aleatorio" : "sequencial")
          }>
            <Text>Sorteio: {sorteioMode === "sequencial" ? "📋 Ordem Pre-definida" : "🎲 Aleatório cada vez"}</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => setAuto(!auto)}>
            <Text>{auto ? "⏹ Auto Draw: ATIVADO" : "▶ Auto Draw: DESATIVADO"}</Text>
          </TouchableOpacity>

          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Text>Qtd Auto:</Text>
            <TouchableOpacity onPress={() => setAutoCount(p => Math.max(1, p-1))}><Text>-</Text></TouchableOpacity>
            <Text style={{ fontWeight: "bold" }}>{autoCount}</Text>
            <TouchableOpacity onPress={() => setAutoCount(p => p+1)}><Text>+</Text></TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

/* ================= ESTILOS ================= */
const styles = StyleSheet.create({
  container: { alignItems: "center", padding: 20 },
  titulo: { fontSize: 26, fontWeight: "bold", marginBottom: 20 },

  mesa: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 12 },

  cartaContainer: { width: 90, height: 140 },
  carta: {
    width: 90, height: 140, borderRadius: 16, borderWidth: 6,
    justifyContent: "center", alignItems: "center", backfaceVisibility: "hidden",
  },
  cartaFrente: { position: "absolute" },

  nome: { fontWeight: "bold", textAlign: "center", fontSize: 13 },
  numero: { position: "absolute", top: 6, right: 8, fontSize: 12, fontWeight: "bold" },

  barraInferior: {
    position: "absolute", bottom: 0, flexDirection: "row", alignItems: "center",
    justifyContent: "space-around", width: "100%", backgroundColor: "#e5e7eb",
    paddingVertical: 12,
  },

  contador: { fontWeight: "bold" },
  botaoTexto: { color: "#fff", fontWeight: "bold" },

  reset: { backgroundColor: "#4b5563", padding: 10, borderRadius: 8 },
  deckCigano: { backgroundColor: "#b91c1c", padding: 10, borderRadius: 8 },
  deckTaro: { backgroundColor: "#1e3a8a", padding: 10, borderRadius: 8 },
  copy: { backgroundColor: "#e5e7eb", padding: 10, borderRadius: 8 },
  menuBtn: { backgroundColor: "#111827", padding: 10, borderRadius: 8 },

  menu: {
    position: "absolute", bottom: 85, right: 15, backgroundColor: "#fff",
    padding: 16, borderRadius: 12, elevation: 10, width: 280, gap: 12,
  },
});

const stylesCigano = StyleSheet.create({
  verso: { backgroundColor: "#111827", borderColor: "#fff" },
  frente: { backgroundColor: "#f9fafb", borderColor: "#000" },
});

const stylesTaro = StyleSheet.create({
  verso: { backgroundColor: "#1e3a8a", borderColor: "#fff" },
  frente: { backgroundColor: "#f9fafb", borderColor: "#1e3a8a" },
});
