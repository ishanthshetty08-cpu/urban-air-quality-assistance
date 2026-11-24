import React, { useEffect, useState } from "react";
import {
  ActivityIndicator, Pressable, SafeAreaView, ScrollView, StyleSheet,
  Text, TextInput, View, Platform
} from "react-native";

const API = process.env.EXPO_PUBLIC_API_URL || "http://127.0.0.1:8000";
const GREEN = "#9BE5B0";
const CARD = "#10251D";

type Air = {
  us_aqi?: number | null; european_aqi?: number | null; pm2_5?: number | null;
  pm10?: number | null; timestamp?: string | null; status: string; source: string;
};

function category(aqi?: number | null) {
  if (aqi == null) return ["Unavailable", "No verified reading"];
  if (aqi <= 50) return ["Good", "Air quality is satisfactory"];
  if (aqi <= 100) return ["Moderate", "Sensitive people should consider reducing prolonged exertion"];
  if (aqi <= 150) return ["Unhealthy for sensitive groups", "Sensitive groups should reduce prolonged outdoor exertion"];
  if (aqi <= 200) return ["Unhealthy", "Reduce prolonged or strenuous outdoor activity"];
  if (aqi <= 300) return ["Very unhealthy", "Avoid outdoor exertion and follow local advisories"];
  return ["Hazardous", "Avoid outdoor exposure and follow official emergency guidance"];
}

export default function Home() {
  const [city, setCity] = useState("Bengaluru, India");
  const [lat, setLat] = useState("12.9716");
  const [lon, setLon] = useState("77.5946");
  const [air, setAir] = useState<Air | null>(null);
  const [loading, setLoading] = useState(false);
  const [family, setFamily] = useState("Family with children");
  const [commute, setCommute] = useState("Two-wheeler / car");
  const [question, setQuestion] = useState("Create a practical clean-air plan for my family today.");
  const [answer, setAnswer] = useState("");
  const [asking, setAsking] = useState(false);
  const [tab, setTab] = useState("Home");

  async function loadAir() {
    setLoading(true);
    try {
      const r = await fetch(`${API}/api/air-quality?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}`);
      if (!r.ok) throw new Error("AQI request failed");
      setAir(await r.json());
    } catch {
      setAir({ status: "unavailable", source: "Open-Meteo Air Quality" });
    } finally { setLoading(false); }
  }

  async function askAI(custom?: string) {
    setAsking(true); setAnswer("");
    try {
      const r = await fetch(`${API}/api/assistant`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          location: city, family_type: family, commute, concerns: "Family wellbeing and practical budget",
          air_quality: air || {}, question: custom || question
        })
      });
      const data = await r.json();
      setAnswer(data.answer || "No response returned.");
    } catch {
      setAnswer("Cannot reach the backend. Check that FastAPI is running and EXPO_PUBLIC_API_URL points to your computer's IP address.");
    } finally { setAsking(false); }
  }

  useEffect(() => { loadAir(); }, []);
  const [label, detail] = category(air?.us_aqi);

  const Card = ({ children, style }: any) => <View style={[styles.card, style]}>{children}</View>;
  const Action = ({ title, subtitle, onPress }: any) => (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.action, pressed && { opacity: 0.7 }]}>
      <View style={{ flex: 1 }}><Text style={styles.actionTitle}>{title}</Text><Text style={styles.muted}>{subtitle}</Text></View>
      <Text style={{ color: GREEN, fontSize: 20 }}>›</Text>
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <View><Text style={styles.eyebrow}>YOUR PERSONAL CLEAN-AIR COMPANION</Text><Text style={styles.brand}>Smart Air <Text style={{ color: GREEN }}>Guardian</Text></Text></View>
          <View style={styles.livePill}><View style={styles.dot}/><Text style={styles.liveText}>AIR WATCH</Text></View>
        </View>

        <View style={styles.hero}>
          <Text style={styles.eyebrow}>BREATHE BETTER. LIVE SMARTER.</Text>
          <Text style={styles.heroTitle}>Small choices.{'\n'}Cleaner tomorrows.</Text>
          <Text style={styles.muted}>Understand your air. Protect your people. Make every action count.</Text>
        </View>

        <View style={styles.sectionHead}><Text style={styles.sectionTitle}>Air quality snapshot</Text><Pressable onPress={loadAir}><Text style={styles.link}>↻ Refresh</Text></Pressable></View>
        <Card>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.muted}>LOCATION</Text>
              <TextInput value={city} onChangeText={setCity} style={styles.cityInput} placeholderTextColor="#7F978B"/>
            </View>
            <View style={styles.aqiBubble}><Text style={styles.aqiNumber}>{air?.us_aqi ?? "—"}</Text><Text style={styles.aqiSmall}>US AQI*</Text></View>
          </View>
          <Text style={styles.status}>{loading ? "Checking air data…" : label}</Text>
          <Text style={styles.muted}>{loading ? "Connecting to air-quality provider" : detail}</Text>
          <View style={styles.metrics}>
            <View><Text style={styles.metricValue}>{air?.pm2_5 ?? "—"}</Text><Text style={styles.muted}>PM2.5 µg/m³</Text></View>
            <View><Text style={styles.metricValue}>{air?.pm10 ?? "—"}</Text><Text style={styles.muted}>PM10 µg/m³</Text></View>
            <View><Text style={styles.metricValue}>{air?.european_aqi ?? "—"}</Text><Text style={styles.muted}>EU AQI</Text></View>
          </View>
          <Text style={styles.footnote}>*Modeled US AQI estimate from {air?.source || "Open-Meteo"}. Not an official CPCB station reading.</Text>
          {air?.timestamp ? <Text style={styles.footnote}>Provider time: {air.timestamp}</Text> : null}
          <View style={styles.coords}>
            <TextInput value={lat} onChangeText={setLat} style={styles.coordInput} keyboardType="decimal-pad" placeholder="Latitude"/>
            <TextInput value={lon} onChangeText={setLon} style={styles.coordInput} keyboardType="decimal-pad" placeholder="Longitude"/>
            <Pressable onPress={loadAir} style={styles.smallButton}><Text style={styles.smallButtonText}>Update</Text></Pressable>
          </View>
        </Card>

        <View style={styles.sectionHead}><Text style={styles.sectionTitle}>Your clean-air actions</Text><Text style={styles.link}>TODAY</Text></View>
        <Card>
          <Action title="Choose the right time outdoors" subtitle="Check current conditions before exercise or outdoor play." onPress={() => askAI("Suggest safe timing and activity adjustments based on the supplied air snapshot.")}/>
          <Action title="Make indoor air cleaner" subtitle="Control smoke and dust; use filtration where appropriate." onPress={() => askAI("Give practical indoor air quality improvements for my home.")}/>
          <Action title="Travel with less impact" subtitle="Compare shared transport and lower-emission options." onPress={() => askAI("Suggest realistic lower-emission commuting alternatives and explain estimated impact.")}/>
        </Card>

        <View style={styles.sectionHead}><Text style={styles.sectionTitle}>Personalize your plan</Text></View>
        <Card>
          <Text style={styles.fieldLabel}>HOUSEHOLD</Text>
          <View style={styles.chips}>{["Family with children","Adults","Older adults","Mixed household"].map(x =>
            <Pressable key={x} onPress={() => setFamily(x)} style={[styles.chip, family === x && styles.chipActive]}><Text style={[styles.chipText, family === x && { color: "#071712" }]}>{x}</Text></Pressable>)}</View>
          <Text style={styles.fieldLabel}>MAIN COMMUTE</Text>
          <View style={styles.chips}>{["Public transport","Two-wheeler / car","Walk / cycle","Work from home"].map(x =>
            <Pressable key={x} onPress={() => setCommute(x)} style={[styles.chip, commute === x && styles.chipActive]}><Text style={[styles.chipText, commute === x && { color: "#071712" }]}>{x}</Text></Pressable>)}</View>
        </Card>

        <View style={styles.sectionHead}><Text style={styles.sectionTitle}>Ask your AI guardian</Text><Text style={styles.link}>GEMINI</Text></View>
        <Card>
          <Text style={styles.muted}>Your assistant uses your household preferences and the latest available air snapshot.</Text>
          <TextInput value={question} onChangeText={setQuestion} multiline style={styles.question} placeholder="Ask about today's air..." placeholderTextColor="#7F978B"/>
          <Pressable disabled={asking} onPress={() => askAI()} style={styles.primaryButton}>
            {asking ? <ActivityIndicator color="#071712"/> : <Text style={styles.primaryText}>✦  Generate my clean-air plan</Text>}
          </Pressable>
          {answer ? <View style={styles.answer}><Text style={styles.answerTitle}>YOUR PERSONALIZED PLAN</Text><Text style={styles.answerText}>{answer}</Text></View> : null}
        </Card>

        <View style={styles.sectionHead}><Text style={styles.sectionTitle}>Your impact, made visible</Text></View>
        <Card style={styles.impactCard}>
          <Text style={styles.impactTitle}>Every shared trip is a step forward.</Text>
          <Text style={styles.muted}>Illustrative example: replacing one solo 10 km car trip with a shared ride can reduce per-person travel emissions. Actual savings depend on vehicle, occupancy, fuel and route.</Text>
          <Pressable onPress={() => askAI("Explain the environmental impact of carpooling for a 10 km commute. Clearly state assumptions and do not claim it immediately changes local AQI.")}><Text style={styles.link}>Explore my impact →</Text></Pressable>
        </Card>

        <View style={styles.footer}>
          <Text style={styles.footerBrand}>SMART AIR GUARDIAN</Text>
          <Text style={styles.footnote}>Environmental guidance, not medical advice. For official local AQI alerts, consult CPCB or your State Pollution Control Board. If you have severe or worsening symptoms, seek medical care.</Text>
          <Text style={styles.footnote}>Built for PromptWar • Powered by Gemini</Text>
        </View>
      </ScrollView>
      <View style={styles.bottomNav}>{["Home","Plan","Community"].map(x =>
        <Pressable key={x} onPress={() => { setTab(x); if(x === "Plan") askAI("Create a detailed daily plan for my household."); if(x === "Community") askAI("Suggest a practical 7-day clean-air community challenge."); }}><Text style={[styles.navText, tab === x && styles.navActive]}>{x === "Home" ? "⌂" : x === "Plan" ? "✧" : "♧"}{"\n"}{x}</Text></Pressable>)}</View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe:{flex:1,backgroundColor:"#071712"}, container:{padding:20,paddingBottom:110,maxWidth:900,width:"100%",alignSelf:"center"},
  header:{flexDirection:"row",justifyContent:"space-between",alignItems:"center",marginTop:12,marginBottom:24},
  eyebrow:{fontSize:10,letterSpacing:2,color:"#8EB6A0",fontWeight:"700"}, brand:{fontSize:23,fontWeight:"800",color:"#F2FFF6",marginTop:5},
  livePill:{borderWidth:1,borderColor:"#315B45",borderRadius:30,paddingHorizontal:10,paddingVertical:7,flexDirection:"row",alignItems:"center",gap:6},
  dot:{width:7,height:7,borderRadius:5,backgroundColor:GREEN},liveText:{fontSize:9,color:GREEN,fontWeight:"800",letterSpacing:1},
  hero:{backgroundColor:"#123B2A",borderRadius:22,padding:23,marginBottom:26,borderWidth:1,borderColor:"#24573D"},
  heroTitle:{fontSize:34,lineHeight:39,color:"#F2FFF6",fontWeight:"800",marginVertical:12},muted:{color:"#9BB1A5",fontSize:12,lineHeight:18},
  sectionHead:{flexDirection:"row",justifyContent:"space-between",alignItems:"center",marginBottom:11,marginTop:8},
  sectionTitle:{color:"#F0FFF4",fontSize:17,fontWeight:"700"},link:{color:GREEN,fontSize:11,fontWeight:"800"},
  card:{backgroundColor:CARD,borderRadius:18,padding:17,marginBottom:20,borderWidth:1,borderColor:"#1E3B2D"},
  row:{flexDirection:"row",justifyContent:"space-between",alignItems:"center"},cityInput:{color:"#F2FFF6",fontSize:17,fontWeight:"700",paddingVertical:7},
  aqiBubble:{width:82,height:82,borderRadius:18,backgroundColor:"#1B3D2D",alignItems:"center",justifyContent:"center"},
  aqiNumber:{color:GREEN,fontSize:30,fontWeight:"800"},aqiSmall:{color:"#A8C5B1",fontSize:9},
  status:{color:"#F2FFF6",fontSize:19,fontWeight:"800",marginTop:15},metrics:{flexDirection:"row",justifyContent:"space-between",paddingVertical:18,marginTop:15,borderTopWidth:1,borderBottomWidth:1,borderColor:"#294638"},
  metricValue:{fontSize:20,color:"#F2FFF6",fontWeight:"700",marginBottom:4},footnote:{color:"#718C7D",fontSize:10,lineHeight:15,marginTop:9},
  coords:{flexDirection:"row",gap:8,marginTop:14,alignItems:"center"},coordInput:{flex:1,minWidth:50,backgroundColor:"#071712",color:"#E8FFF0",padding:9,borderRadius:8,fontSize:12},
  smallButton:{backgroundColor:"#244D38",padding:10,borderRadius:8},smallButtonText:{color:GREEN,fontWeight:"700",fontSize:11},
  action:{flexDirection:"row",alignItems:"center",paddingVertical:13,borderBottomWidth:1,borderColor:"#254133"},actionTitle:{color:"#ECFFF2",fontWeight:"700",fontSize:13,marginBottom:4},
  fieldLabel:{color:"#91B29D",fontSize:10,fontWeight:"800",letterSpacing:1,marginBottom:9,marginTop:5},
  chips:{flexDirection:"row",flexWrap:"wrap",gap:7,marginBottom:15},chip:{borderRadius:30,borderWidth:1,borderColor:"#42604E",paddingHorizontal:11,paddingVertical:8},chipActive:{backgroundColor:GREEN,borderColor:GREEN},
  chipText:{fontSize:11,color:"#C7D9CD"},question:{minHeight:80,color:"#F2FFF6",backgroundColor:"#071712",borderRadius:12,padding:12,textAlignVertical:"top",marginTop:13},
  primaryButton:{backgroundColor:GREEN,borderRadius:12,padding:14,alignItems:"center",marginTop:12},primaryText:{color:"#071712",fontWeight:"900",fontSize:13},
  answer:{backgroundColor:"#071712",borderRadius:12,padding:14,marginTop:14},answerTitle:{color:GREEN,fontSize:10,fontWeight:"900",letterSpacing:1,marginBottom:9},answerText:{color:"#E5F5E9",fontSize:13,lineHeight:21},
  impactCard:{backgroundColor:"#153A2A"},impactTitle:{color:"#EFFFF3",fontSize:18,fontWeight:"800",marginBottom:8},
  footer:{paddingVertical:20},footerBrand:{color:GREEN,fontWeight:"900",letterSpacing:2,fontSize:11,marginBottom:6},
  bottomNav:{position:"absolute",bottom:0,left:0,right:0,backgroundColor:"#0D2119",borderTopWidth:1,borderColor:"#244032",paddingVertical:12,paddingHorizontal:30,flexDirection:"row",justifyContent:"space-around"},
  navText:{color:"#789283",fontSize:11,textAlign:"center",lineHeight:19},navActive:{color:GREEN,fontWeight:"900"}
});
