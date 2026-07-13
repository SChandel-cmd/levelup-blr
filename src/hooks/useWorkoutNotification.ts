import { useEffect, useRef } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { useWorkoutStore } from '@/stores/workout';
import {
  setupWorkoutNotificationChannel,
  requestWorkoutNotificationPermission,
  showWorkoutNotification,
  clearWorkoutNotification,
} from '@/lib/workoutNotification';
import { updateWorkoutWidget, clearWorkoutWidget } from '@/lib/workoutWidget';

export function useWorkoutNotification() {
  const routineName = useWorkoutStore((s) => s.routineName);
  const loggedSets = useWorkoutStore((s) => s.loggedSets);
  const exercises = useWorkoutStore((s) => s.exercises);
  const currentExerciseIndex = useWorkoutStore((s) => s.currentExerciseIndex);
  const sessionId = useWorkoutStore((s) => s.sessionId);

  const isActive = !!sessionId;
  const startedAtRef = useRef(Date.now());
  const inBackgroundRef = useRef(false);

  // Keep a ref with latest values so the AppState callback never reads stale closures
  const latestRef = useRef({ isActive, routineName, loggedSets, exercises, currentExerciseIndex });
  latestRef.current = { isActive, routineName, loggedSets, exercises, currentExerciseIndex };

  // Record when the session actually starts
  useEffect(() => {
    if (sessionId) startedAtRef.current = Date.now();
  }, [sessionId]);

  // One-time setup: channel + permissions + AppState listener
  useEffect(() => {
    // Await both so the channel exists before any notification fires
    void setupWorkoutNotificationChannel().then(() =>
      requestWorkoutNotificationPermission(),
    );

    function handleAppStateChange(nextState: AppStateStatus) {
      const { isActive, routineName, loggedSets, exercises, currentExerciseIndex } =
        latestRef.current;
      const goingToBackground = nextState === 'background' || nextState === 'inactive';
      inBackgroundRef.current = goingToBackground;

      console.log(`[workout-notif] AppState → ${nextState} | isActive=${isActive} | sets=${loggedSets.length}`);

      const exerciseName = exercises[currentExerciseIndex]?.exercise?.name ?? 'Workout';
      if (goingToBackground && isActive) {
        void showWorkoutNotification({
          routineName,
          setsLogged: loggedSets.length,
          currentExerciseName: exerciseName,
          startedAt: startedAtRef.current,
        });
        updateWorkoutWidget(routineName, loggedSets.length, exerciseName);
      } else {
        void clearWorkoutNotification();
      }
    }

    const sub = AppState.addEventListener('change', handleAppStateChange);
    return () => {
      sub.remove();
      void clearWorkoutNotification();
      clearWorkoutWidget();
    };
  }, []);

  // Update notification + widget content whenever sets change while already in background
  useEffect(() => {
    if (!inBackgroundRef.current || !isActive) return;
    const exerciseName = exercises[currentExerciseIndex]?.exercise?.name ?? 'Workout';
    void showWorkoutNotification({
      routineName,
      setsLogged: loggedSets.length,
      currentExerciseName: exerciseName,
      startedAt: startedAtRef.current,
    });
    updateWorkoutWidget(routineName, loggedSets.length, exerciseName);
  }, [loggedSets.length, currentExerciseIndex, isActive, routineName, exercises]);

  // Clear immediately when the workout ends
  useEffect(() => {
    if (!isActive) {
      void clearWorkoutNotification();
      clearWorkoutWidget();
    }
  }, [isActive]);
}
