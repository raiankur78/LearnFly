/**
 * LearnFly Firestore Security Rules Verification Suite
 * Covers the Dirty Dozen attack vectors defined in security_spec.md.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  authUid: string | null;
  emailVerified: boolean;
  payload?: Record<string, unknown>;
  expectedOutcome: 'PERMISSION_DENIED';
}

export const dirtyDozenPayloads: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Identity Spoofing on Profile Create',
    operation: 'create',
    path: '/users/userA',
    authUid: 'userB',
    emailVerified: true,
    payload: { uid: 'userA', displayName: 'Attacker', email: 'b@example.com' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Shadow Field Injection on Profile',
    operation: 'create',
    path: '/users/userA',
    authUid: 'userA',
    emailVerified: true,
    payload: { uid: 'userA', displayName: 'Alice', email: 'a@example.com', isAdmin: true },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Unverified Email Write',
    operation: 'create',
    path: '/users/userA',
    authUid: 'userA',
    emailVerified: false,
    payload: { uid: 'userA', displayName: 'Alice', email: 'a@example.com' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Cross-User PII Read',
    operation: 'get',
    path: '/users/userA',
    authUid: 'userB',
    emailVerified: true,
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Blanket Collection List Attempt',
    operation: 'list',
    path: '/users/userA/topics',
    authUid: 'userB',
    emailVerified: true,
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'OwnerId Tampering on Topic Create',
    operation: 'create',
    path: '/users/userA/topics/python_1',
    authUid: 'userA',
    emailVerified: true,
    payload: { ownerId: 'userB', topicName: 'Python' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'ID Poisoning on Topic Path',
    operation: 'create',
    path: '/users/userA/topics/invalid$id!',
    authUid: 'userA',
    emailVerified: true,
    payload: { ownerId: 'userA', topicName: 'Python' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Timestamp Forgery on Topic Create',
    operation: 'create',
    path: '/users/userA/topics/python_1',
    authUid: 'userA',
    emailVerified: true,
    payload: { ownerId: 'userA', topicName: 'Python', createdAt: '2020-01-01T00:00:00Z' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Immutable Field Mutation on Topic Update',
    operation: 'update',
    path: '/users/userA/topics/python_1',
    authUid: 'userA',
    emailVerified: true,
    payload: { initialSkillLevel: 'Advanced' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Array Exhaustion Attack on Topic Update',
    operation: 'update',
    path: '/users/userA/topics/python_1',
    authUid: 'userA',
    emailVerified: true,
    payload: { completedResourceIds: Array.from({ length: 60 }, (_, i) => `res_${i}`) },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Assessment History Tampering',
    operation: 'update',
    path: '/users/userA/assessments/attempt_1',
    authUid: 'userA',
    emailVerified: true,
    payload: { scorePercent: 100 },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Orphaned Subcollection Write Without User Profile',
    operation: 'create',
    path: '/users/orphanUser/topics/python_1',
    authUid: 'orphanUser',
    emailVerified: true,
    payload: { ownerId: 'orphanUser', topicName: 'Python' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
];
