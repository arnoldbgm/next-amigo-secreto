// stores/useRoomStore.ts
import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

type Participant = {
  id: string;
  name: string;
};

interface RoomState {
  roomCode: string | null;
  status: 'predicting' | 'locked' | 'results' | null;
  participants: Participant[];
  currentUser: (Participant & { isAdmin: boolean }) | null;
  
  // Acciones
  setInitialData: (data: {
    roomCode: string;
    status: 'predicting' | 'locked' | 'results';
    participants: Participant[];
    currentUser: Participant & { isAdmin: boolean };
  }) => void;
  
  addParticipant: (participant: Participant) => void;
  
  setStatus: (status: 'predicting' | 'locked' | 'results') => void;
  
  clearStore: () => void;
}

const useRoomStore = create<RoomState>()(
  devtools(
    (set) => ({
      // Estado inicial
      roomCode: null,
      status: null,
      participants: [],
      currentUser: null,

      // --- ACCIONES ---
      setInitialData: (data) => set({
        roomCode: data.roomCode,
        status: data.status,
        participants: data.participants,
        currentUser: data.currentUser,
      }),
      
      addParticipant: (participant) => set((state) => ({
        participants: [...state.participants, participant]
      })),
      
      setStatus: (status) => set({ status }),

      clearStore: () => set({
        roomCode: null,
        status: null,
        participants: [],
        currentUser: null,
      }),
    }),
    { name: 'RoomStore' } // Nombre para el devtools
  )
);

export default useRoomStore;
