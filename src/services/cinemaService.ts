import { 
  collection, 
  doc, 
  setDoc, 
  deleteDoc, 
  onSnapshot, 
  getDocs,
  writeBatch
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { CinemaLocation, ALL_CINEMAS, StudioPricing } from '../data/cinemaData';

const COLLECTION_NAME = 'cinemas';

// Real-time listener for cinemas with automatic base merging
export function subscribeToCinemas(
  onData: (cinemas: CinemaLocation[]) => void,
  onError?: (error: Error) => void
): () => void {
  const cinemasRef = collection(db, COLLECTION_NAME);

  return onSnapshot(
    cinemasRef,
    (snapshot) => {
      // Start with all 112 default cinemas so none ever disappear
      const map = new Map<string, CinemaLocation>();
      ALL_CINEMAS.forEach((c) => {
        map.set(c.id, { ...c });
      });

      // Apply live updates, additions, or deletions from Firestore
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as CinemaLocation & { isDeleted?: boolean };
        const id = docSnap.id;

        if (data.isDeleted) {
          map.delete(id);
        } else {
          // Strictly clean studios so deleted or 0-count formats are excluded
          const cleanStudios: Record<string, number> = {};
          if (data.studios && typeof data.studios === 'object') {
            Object.entries(data.studios).forEach(([fmt, val]) => {
              if (typeof val === 'number' && val > 0) {
                cleanStudios[fmt] = val;
              }
            });
          }

          const cleanPricing: Record<string, StudioPricing> = {};
          if (data.pricing && typeof data.pricing === 'object') {
            Object.keys(cleanStudios).forEach((fmt) => {
              if (data.pricing?.[fmt]) {
                cleanPricing[fmt] = data.pricing[fmt]!;
              }
            });
          }

          const existing = map.get(id);
          map.set(id, {
            ...(existing || {}),
            ...data,
            id,
            studios: cleanStudios,
            pricing: cleanPricing,
            totalStudios: Object.values(cleanStudios).reduce((acc, v) => acc + v, 0),
          });
        }
      });

      const list = Array.from(map.values());
      // Sort alphabetically by name
      list.sort((a, b) => a.name.localeCompare(b.name, 'id', { sensitivity: 'base' }));
      onData(list);
    },
    (err) => {
      console.error('Error subscribing to cinemas:', err);
      if (onError) onError(err);
      handleFirestoreError(err, OperationType.LIST, COLLECTION_NAME);
    }
  );
}

// Save or Update a single cinema location to Firestore (live sync to all devices)
export async function saveCinemaToFirestore(cinema: CinemaLocation): Promise<void> {
  const cinemaDocRef = doc(db, COLLECTION_NAME, cinema.id);
  
  // Clean studios so deleted or 0-count formats are completely excluded
  const cleanStudios: Record<string, number> = {};
  if (cinema.studios && typeof cinema.studios === 'object') {
    Object.entries(cinema.studios).forEach(([fmt, val]) => {
      if (typeof val === 'number' && val > 0) {
        cleanStudios[fmt] = val;
      }
    });
  }

  const cleanPricing: Record<string, StudioPricing> = {};
  if (cinema.pricing && typeof cinema.pricing === 'object') {
    Object.keys(cleanStudios).forEach((fmt) => {
      if (cinema.pricing?.[fmt]) {
        cleanPricing[fmt] = {
          weekday: typeof cinema.pricing[fmt]?.weekday === 'number' ? cinema.pricing[fmt]!.weekday : 0,
          friday: typeof cinema.pricing[fmt]?.friday === 'number' ? cinema.pricing[fmt]!.friday : 0,
          weekend: typeof cinema.pricing[fmt]?.weekend === 'number' ? cinema.pricing[fmt]!.weekend : 0,
        };
      }
    });
  }

  const payload = {
    id: cinema.id,
    name: cinema.name,
    city: cinema.city,
    address: cinema.address,
    studios: cleanStudios,
    pricing: cleanPricing,
    totalStudios: Object.values(cleanStudios).reduce((acc, v) => acc + v, 0),
    isDeleted: false,
    updatedAt: new Date().toISOString()
  };

  try {
    // Overwrite the document completely without merge:true so deleted studio formats are permanently removed
    await setDoc(cinemaDocRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${COLLECTION_NAME}/${cinema.id}`);
  }
}

// Delete a cinema by marking isDeleted in Firestore
export async function deleteCinemaFromFirestore(cinemaId: string): Promise<void> {
  const cinemaDocRef = doc(db, COLLECTION_NAME, cinemaId);
  try {
    await setDoc(cinemaDocRef, { isDeleted: true, updatedAt: new Date().toISOString() }, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${COLLECTION_NAME}/${cinemaId}`);
  }
}

// Reset cloud database back to default base cinemas
export async function resetCinemasInFirestore(): Promise<void> {
  try {
    const cinemasRef = collection(db, COLLECTION_NAME);
    const snap = await getDocs(cinemasRef);
    if (snap.empty) return;

    const batch = writeBatch(db);
    snap.forEach((d) => {
      batch.delete(d.ref);
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, COLLECTION_NAME);
  }
}
