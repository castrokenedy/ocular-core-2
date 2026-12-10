import { useSyncExternalStore } from "react";
import { DEMO_MODE } from "@/config/demo";

export type DemoRole = "medico" | "recepcao";

export interface DemoIdentity {
  role: DemoRole;
  physicianName: string;
  physicianCrm: string;
  physicianSpecialty: string;
  receptionistName: string;
  clinicName: string;
}

const STORAGE_ROLE_KEY = "ocular_ws_demo_role";
const STORAGE_DOC_KEY = "ocular_ws_demo_physician";

export const DEMO_PHYSICIANS = [
  { name: "Dr. Robert Chen", crm: "CRM-SP 118420", specialty: "Retina e Vítreo", sala: "Consultório 01" },
  { name: "Dra. Helena Vasconcelos", crm: "CRM-ES 4821", specialty: "Glaucoma e Segmento Anterior", sala: "Consultório 02" },
  { name: "Dr. David Williams", crm: "CRM-SP 129304", specialty: "Catarata e Córnea", sala: "Consultório 03" },
  { name: "Dra. Emily Carter", crm: "CRM-SP 134510", specialty: "Oftalmologia Geral", sala: "Consultório 04" },
] as const;

function readInitialRole(): DemoRole {
  if (typeof window === "undefined") return "medico";
  const saved = window.localStorage.getItem(STORAGE_ROLE_KEY);
  return saved === "recepcao" ? "recepcao" : "medico";
}

function readInitialPhysician(): string {
  if (typeof window === "undefined") return DEMO_PHYSICIANS[0].name;
  const saved = window.localStorage.getItem(STORAGE_DOC_KEY);
  return DEMO_PHYSICIANS.some((p) => p.name === saved) ? saved! : DEMO_PHYSICIANS[0].name;
}

let currentState: { role: DemoRole; physicianName: string } = {
  role: readInitialRole(),
  physicianName: readInitialPhysician(),
};

const listeners = new Set<() => void>();
function emit() {
  listeners.forEach((l) => l());
}

export function setDemoRole(role: DemoRole) {
  currentState = { ...currentState, role };
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_ROLE_KEY, role);
  }
  emit();
}

export function setDemoPhysician(physicianName: string) {
  if (!DEMO_PHYSICIANS.some((p) => p.name === physicianName)) return;
  currentState = { ...currentState, physicianName };
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_DOC_KEY, physicianName);
  }
  emit();
}

export function getDemoIdentity(): DemoIdentity {
  const doc = DEMO_PHYSICIANS.find((p) => p.name === currentState.physicianName) ?? DEMO_PHYSICIANS[0];
  return {
    role: currentState.role,
    physicianName: doc.name,
    physicianCrm: doc.crm,
    physicianSpecialty: doc.specialty,
    receptionistName: "Ana Paula Mendes",
    clinicName: "Instituto Ocular · Unidade Matriz (Homologação)",
  };
}

export function useDemoSession() {
  const snapshot = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => currentState
  );

  const doc = DEMO_PHYSICIANS.find((p) => p.name === snapshot.physicianName) ?? DEMO_PHYSICIANS[0];
  return {
    enabled: DEMO_MODE,
    role: snapshot.role,
    physicianName: doc.name,
    physicianCrm: doc.crm,
    physicianSpecialty: doc.specialty,
    physicianRoom: doc.sala,
    receptionistName: "Ana Paula Mendes",
    clinicName: "Instituto Ocular · Unidade Matriz",
    setRole: setDemoRole,
    setPhysician: setDemoPhysician,
  };
}
