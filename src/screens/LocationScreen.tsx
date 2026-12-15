/* eslint-disable no-restricted-imports -- écran de nihal, styles Text natifs conservés */
import { Ionicons } from '@expo/vector-icons';
import { Alert, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COLORS, METRICS } from '../constants/theme';

interface LocationScreenProps {
  onBackToLogin: () => void;
  /** Appelé quand le chauffeur autorise la localisation (demande de permission). */
  onAuthorize?: () => void | Promise<void>;
}

export default function LocationScreen({ onBackToLogin, onAuthorize }: LocationScreenProps) {
  const handleAuthorize = (): void => {
    if (onAuthorize) {
      void onAuthorize();
      return;
    }
    Alert.alert(
      'Localisation activée',
      'La position du bus sera partagée uniquement pendant votre service.',
      [{ text: 'OK' }]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {/* Illustration carte + pin bus */}
        <View style={styles.mapCard}>
          <View style={styles.gridRow}>
            <View style={styles.block} />
            <View style={styles.block} />
            <View style={styles.block} />
          </View>
          <View style={styles.gridRow}>
            <View style={styles.blockTall} />
            <View style={styles.greenZone} />
          </View>

          {/* Trajet simplifié */}
          <View style={styles.routeHorizontal} />
          <View style={styles.routeVertical} />

          {/* Cercles + Pin */}
          <View style={styles.outerCircle}>
            <View style={styles.innerCircle}>
              <View style={styles.pinCircle}>
                <Ionicons name="bus" size={22} color={COLORS.marine} />
              </View>
            </View>
          </View>
        </View>

        {/* Titre et description */}
        <Text style={styles.title}>Activez la localisation</Text>
        <Text style={styles.description}>
          BusDriver partage la position du bus avec le dépôt, uniquement pendant votre service.
        </Text>

        {/* Liste des 3 avantages */}
        <View style={styles.benefitsList}>
          <View style={styles.benefitItem}>
            <View style={styles.iconCircle}>
              <Ionicons name="location-outline" size={20} color={COLORS.marine} />
            </View>
            <Text style={styles.benefitText}>Suivi du bus en temps réel par le dépôt</Text>
          </View>

          <View style={styles.benefitItem}>
            <View style={styles.iconCircle}>
              <Ionicons name="time-outline" size={20} color={COLORS.marine} />
            </View>
            <Text style={styles.benefitText}>Heures d&apos;arrivée calculées automatiquement</Text>
          </View>

          <View style={styles.benefitItem}>
            <View style={styles.iconCircle}>
              <Ionicons name="warning-outline" size={20} color={COLORS.marine} />
            </View>
            <Text style={styles.benefitText}>Position jointe à vos signalements</Text>
          </View>
        </View>

        {/* Actions en bas */}
        <View style={styles.bottomActions}>
          <TouchableOpacity
            style={styles.primaryButton}
            activeOpacity={0.85}
            onPress={handleAuthorize}>
            <Ionicons name="navigate-outline" size={18} color={COLORS.marine} />
            <Text style={styles.primaryButtonText}>Autoriser la localisation</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.laterButton} onPress={onBackToLogin}>
            <Text style={styles.laterText}>Plus tard</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.blanc,
  },
  content: {
    flex: 1,
    paddingHorizontal: METRICS.margin,
    paddingTop: 16,
    paddingBottom: 20,
    justifyContent: 'space-between',
  },
  mapCard: {
    height: 220,
    borderRadius: 24,
    backgroundColor: '#E5E9F0',
    overflow: 'hidden',
    padding: 12,
    justifyContent: 'space-between',
    position: 'relative',
  },
  gridRow: {
    flexDirection: 'row',
    gap: 12,
  },
  block: {
    flex: 1,
    height: 68,
    backgroundColor: '#F3F5F8',
    borderRadius: 8,
  },
  blockTall: {
    flex: 1.2,
    height: 105,
    backgroundColor: '#F3F5F8',
    borderRadius: 8,
  },
  greenZone: {
    flex: 1.4,
    height: 105,
    backgroundColor: '#DCEAD8',
    borderRadius: 12,
  },
  routeHorizontal: {
    position: 'absolute',
    bottom: 42,
    left: 24,
    width: 115,
    height: 4,
    backgroundColor: COLORS.marine,
  },
  routeVertical: {
    position: 'absolute',
    top: 46,
    right: 68,
    width: 4,
    height: 132,
    backgroundColor: COLORS.marine,
  },
  outerCircle: {
    position: 'absolute',
    top: 38,
    right: 42,
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: 'rgba(255, 184, 28, 0.20)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  innerCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: 'rgba(255, 184, 28, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.ambre,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.marine,
    marginTop: 18,
  },
  description: {
    fontSize: 15,
    color: COLORS.grisTexte,
    lineHeight: 22,
    marginTop: 8,
  },
  benefitsList: {
    marginTop: 18,
    gap: 14,
  },
  benefitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.ambreClair,
    alignItems: 'center',
    justifyContent: 'center',
  },
  benefitText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.marine,
  },
  bottomActions: {
    marginTop: 20,
  },
  primaryButton: {
    height: METRICS.buttonHeight,
    backgroundColor: COLORS.ambre,
    borderRadius: METRICS.radiusButton,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.marine,
  },
  laterButton: {
    minHeight: METRICS.minTouch,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  laterText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.marine,
  },
});
