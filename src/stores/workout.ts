import { create } from 'zustand';
import type { RoutineExercise } from '@/lib/database.types';

export type LoggedSet = {
  exerciseId: string;
  setNumber: number;
  reps: number;
  weightKg: number;
};

export type CheckinValue = {
  parameter_id: string;
  value: number;
};

type WorkoutStore = {
  // Pre-session
  routineId: string | null;
  routineName: string;
  exercises: RoutineExercise[];
  checkinValues: CheckinValue[];

  // Active session
  sessionId: string | null;
  loggedSets: LoggedSet[];
  currentExerciseIndex: number;

  // Completion result
  xpEarned: number;
  pointsEarned: number;
  leveledUp: boolean;
  newLevel: number;

  // Actions
  prepareWorkout: (routineId: string, routineName: string, exercises: RoutineExercise[]) => void;
  setCheckinValues: (values: CheckinValue[]) => void;
  setSessionId: (id: string) => void;
  logSet: (set: LoggedSet) => void;
  removeLastSet: (exerciseId: string) => void;
  setCurrentExercise: (index: number) => void;
  addExercise: (exercise: RoutineExercise) => void;
  setCompletionResult: (xp: number, pts: number, leveledUp: boolean, newLevel: number) => void;
  reset: () => void;
};

const initialState = {
  routineId: null,
  routineName: '',
  exercises: [],
  checkinValues: [],
  sessionId: null,
  loggedSets: [],
  currentExerciseIndex: 0,
  xpEarned: 0,
  pointsEarned: 0,
  leveledUp: false,
  newLevel: 1,
};

export const useWorkoutStore = create<WorkoutStore>((set) => ({
  ...initialState,

  prepareWorkout: (routineId, routineName, exercises) =>
    set({ routineId, routineName, exercises }),

  setCheckinValues: (values) => set({ checkinValues: values }),

  setSessionId: (id) => set({ sessionId: id }),

  logSet: (s) => set((state) => ({ loggedSets: [...state.loggedSets, s] })),

  removeLastSet: (exerciseId) =>
    set((state) => {
      const sets = [...state.loggedSets];
      const lastIdx = sets.map((s) => s.exerciseId).lastIndexOf(exerciseId);
      if (lastIdx !== -1) sets.splice(lastIdx, 1);
      return { loggedSets: sets };
    }),

  setCurrentExercise: (index) => set({ currentExerciseIndex: index }),

  addExercise: (exercise) =>
    set((state) => {
      if (state.loggedSets.length > 0) return state;
      return {
        exercises: [...state.exercises, exercise],
        currentExerciseIndex: state.exercises.length,
      };
    }),

  setCompletionResult: (xpEarned, pointsEarned, leveledUp, newLevel) =>
    set({ xpEarned, pointsEarned, leveledUp, newLevel }),

  reset: () => set(initialState),
}));
