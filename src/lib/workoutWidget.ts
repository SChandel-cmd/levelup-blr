import { NativeModules, Platform } from 'react-native';

const { WorkoutWidget } = NativeModules;

export function updateWorkoutWidget(
  routineName: string,
  setsLogged: number,
  currentExercise: string,
) {
  if (Platform.OS === 'android') {
    WorkoutWidget?.update(routineName, setsLogged, currentExercise);
  }
}

export function clearWorkoutWidget() {
  if (Platform.OS === 'android') {
    WorkoutWidget?.clear();
  }
}
