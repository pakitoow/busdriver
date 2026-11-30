import { router } from 'expo-router';
import { useState } from 'react';

import * as api from '@/services/api';
import type { Service } from '@/types/models';
import { showMessage } from '@/utils/dialog';

/**
 * "Démarrer le service": vehicle check first (p.6), then the live trip (p.7).
 * If the check was already submitted, starts the service directly.
 */
export function useStartService() {
  const [starting, setStarting] = useState(false);

  async function start(service: Service) {
    if (service.status === 'in_progress') {
      router.navigate('/trajet');
      return;
    }
    if (!service.vehicleChecked) {
      router.push({ pathname: '/vehicle-check', params: { serviceId: service.id } });
      return;
    }
    setStarting(true);
    try {
      await api.startService(service.id);
      router.navigate('/trajet');
    } catch (e) {
      showMessage('Démarrage impossible', api.errorMessage(e));
    } finally {
      setStarting(false);
    }
  }

  return { start, starting };
}
