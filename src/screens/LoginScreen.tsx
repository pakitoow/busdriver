import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useState } from "react";
import {
    Alert,
    KeyboardAvoidingView,
    Platform,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { COLORS, METRICS } from "../constants/theme";

interface LoginScreenProps {
  onLoginSuccess: () => void;
}

export default function LoginScreen({ onLoginSuccess }: LoginScreenProps) {
  const [matricule, setMatricule] = useState<string>("");
  const [motDePasse, setMotDePasse] = useState<string>("");
  const [masquerMdp, setMasquerMdp] = useState<boolean>(true);

  const handleConnexion = (): void => {
    if (!matricule.trim() || !motDePasse.trim()) {
      Alert.alert(
        "Champs requis",
        "Veuillez entrer votre matricule et votre mot de passe.",
      );
      return;
    }
    onLoginSuccess();
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView contentContainerStyle={styles.scroll} bounces={false}>
          {/* Partie supérieure Marine avec logo BusDriver */}
          <View style={styles.topHeader}>
            <View style={styles.pinWrapper}>
              <View style={styles.pinShape}>
                <Ionicons name="bus" size={26} color={COLORS.marine} />
              </View>
              <View style={styles.pinTail} />
            </View>

            <Text style={styles.brandTitle}>
              Bus<Text style={styles.brandHighlight}>Driver</Text>
            </Text>
            <Text style={styles.brandSubtitle}>
              L'application des chauffeurs de bus
            </Text>
          </View>

          {/* Carte blanche arrondie en haut */}
          <View style={styles.card}>
            <Text style={styles.screenTitle}>Connexion</Text>
            <Text style={styles.subtitle}>
              Entrez votre matricule et votre mot de passe.
            </Text>

            {/* Matricule chauffeur */}
            <Text style={styles.label}>Matricule chauffeur</Text>
            <View style={styles.inputBox}>
              <MaterialCommunityIcons
                name="card-account-details-outline"
                size={20}
                color={COLORS.grisTexte}
              />
              <TextInput
                style={styles.input}
                placeholder="Ex. CH-1042"
                placeholderTextColor={COLORS.grisTexte}
                value={matricule}
                onChangeText={setMatricule}
                autoCapitalize="characters"
              />
            </View>

            {/* Mot de passe */}
            <Text style={styles.label}>Mot de passe</Text>
            <View style={styles.inputBox}>
              <Ionicons
                name="lock-closed-outline"
                size={20}
                color={COLORS.grisTexte}
              />
              <TextInput
                style={styles.input}
                placeholder="Votre mot de passe"
                placeholderTextColor={COLORS.grisTexte}
                value={motDePasse}
                onChangeText={setMotDePasse}
                secureTextEntry={masquerMdp}
              />
              <TouchableOpacity
                onPress={() => setMasquerMdp(!masquerMdp)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons
                  name={masquerMdp ? "eye-outline" : "eye-off-outline"}
                  size={20}
                  color={COLORS.grisTexte}
                />
              </TouchableOpacity>
            </View>

            {/* Mot de passe oublié */}
            <TouchableOpacity
              style={styles.forgotLinkWrapper}
              onPress={() =>
                Alert.alert(
                  "Mot de passe oublié",
                  "Contactez votre chef de dépôt.",
                )
              }
            >
              <Text style={styles.forgotLink}>Mot de passe oublié ?</Text>
            </TouchableOpacity>

            {/* Bouton principal Se connecter */}
            <TouchableOpacity
              style={styles.primaryButton}
              activeOpacity={0.85}
              onPress={handleConnexion}
            >
              <Text style={styles.primaryButtonText}>Se connecter →</Text>
            </TouchableOpacity>

            {/* Bas de page */}
            <View style={styles.footerRow}>
              <Text style={styles.footerText}>Problème de connexion ? </Text>
              <TouchableOpacity
                onPress={() =>
                  Alert.alert(
                    "Support dépôt",
                    "Numéro du dépôt : +212 5XX-XX-XX-XX",
                  )
                }
              >
                <Text style={styles.footerLink}>Contacter le dépôt</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.marine,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: "space-between",
  },
  topHeader: {
    alignItems: "center",
    paddingTop: 28,
    paddingBottom: 32,
    paddingHorizontal: METRICS.margin,
  },
  pinWrapper: {
    alignItems: "center",
    marginBottom: 14,
  },
  pinShape: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: COLORS.ambre,
    alignItems: "center",
    justifyContent: "center",
  },
  pinTail: {
    width: 0,
    height: 0,
    marginTop: -2,
    borderLeftWidth: 10,
    borderRightWidth: 10,
    borderTopWidth: 12,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderTopColor: COLORS.ambre,
  },
  brandTitle: {
    fontSize: 32,
    fontWeight: "800",
    color: COLORS.blanc,
  },
  brandHighlight: {
    color: COLORS.ambre,
  },
  brandSubtitle: {
    marginTop: 6,
    fontSize: 14,
    color: "#CBD5E1",
  },
  card: {
    flex: 1,
    backgroundColor: COLORS.blanc,
    borderTopLeftRadius: METRICS.radiusCard,
    borderTopRightRadius: METRICS.radiusCard,
    paddingHorizontal: METRICS.margin,
    paddingTop: 28,
    paddingBottom: 24,
  },
  screenTitle: {
    fontSize: 26,
    fontWeight: "800",
    color: COLORS.marine,
  },
  subtitle: {
    marginTop: 6,
    marginBottom: 22,
    fontSize: 15,
    color: COLORS.grisTexte,
  },
  label: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.marine,
    marginBottom: 8,
  },
  inputBox: {
    flexDirection: "row",
    alignItems: "center",
    height: METRICS.buttonHeight,
    borderWidth: 1.5,
    borderColor: COLORS.bordure,
    borderRadius: METRICS.radiusInput,
    paddingHorizontal: 14,
    marginBottom: 16,
    backgroundColor: COLORS.blanc,
  },
  input: {
    flex: 1,
    marginLeft: 10,
    fontSize: 15,
    color: COLORS.marine,
  },
  forgotLinkWrapper: {
    alignSelf: "flex-end",
    minHeight: METRICS.minTouch,
    justifyContent: "center",
    marginBottom: 12,
  },
  forgotLink: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.marine,
    textDecorationLine: "underline",
  },
  primaryButton: {
    height: METRICS.buttonHeight,
    backgroundColor: COLORS.ambre,
    borderRadius: METRICS.radiusButton,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: "800",
    color: COLORS.marine,
  },
  footerRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    flexWrap: "wrap",
    marginTop: 20,
  },
  footerText: {
    fontSize: 13,
    color: COLORS.grisTexte,
  },
  footerLink: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.marine,
    textDecorationLine: "underline",
  },
});
