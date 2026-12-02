import AsyncStorage from '@react-native-async-storage/async-storage';
import { initialOwnerState, ownerStateSchema, type OwnerState } from './model';
import type { WorkspaceRepository } from './ports';

const storageKey = 'laundly.owner.v1';

export const ownerRepository: WorkspaceRepository = {
  async read(): Promise<OwnerState> {
    const value = await AsyncStorage.getItem(storageKey);
    return value ? ownerStateSchema.parse(JSON.parse(value)) : initialOwnerState;
  },
  write(state: OwnerState): Promise<void> {
    return AsyncStorage.setItem(storageKey, JSON.stringify(state));
  },
};
