// Firestore security rules test specification (run with @firebase/rules-unit-testing + Firestore emulator)
// Dirty Dozen adversarial test payloads from security_spec.md

import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { readFileSync } from 'fs';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';

let testEnv: RulesTestEnvironment;

export async function runSecurityRulesTests() {
  testEnv = await initializeTestEnvironment({
    projectId: 'teamup-rules-test',
    firestore: {
      rules: readFileSync('firestore.rules', 'utf8'),
    },
  });

  try {
    const unauth = testEnv.unauthenticatedContext().firestore();
    const uidA = testEnv
      .authenticatedContext('uidA', { email: 'a@campus.edu', email_verified: true })
      .firestore();
    const uidB = testEnv
      .authenticatedContext('uidB', { email: 'b@campus.edu', email_verified: true })
      .firestore();
    const unverified = testEnv
      .authenticatedContext('uidC', { email: 'c@campus.edu', email_verified: false })
      .firestore();

    // 1. Unauthenticated read of /users/uidA
    await assertFails(getDoc(doc(unauth, 'users', 'uidA')));

    // Seed profile for uidA
    await assertSucceeds(
      setDoc(doc(uidA, 'users', 'uidA'), {
        uid: 'uidA',
        name: 'Student A',
        email: 'a@campus.edu',
        college: 'Demo College',
        department: 'CSE',
        semester: '5th',
        skills: ['React'],
        wantsToLearn: ['Node'],
        bio: '',
        contact: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );

    // 2. Cross-user read of /users/uidA by uidB
    await assertFails(getDoc(doc(uidB, 'users', 'uidA')));

    // 3. Unverified email creating a team
    await assertFails(
      setDoc(doc(unverified, 'teams', 'tmUnv'), {
        id: 'tmUnv',
        teamName: 'Bad',
        eventName: 'SIH',
        description: '',
        requiredSkills: ['React'],
        maxSize: 4,
        memberCount: 1,
        memberIds: ['uidC'],
        leaderUid: 'uidC',
        leaderName: 'C',
        leaderCollege: 'Demo',
        status: 'open',
        isPublic: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );

    // 4. Identity spoofing on /teams/tmSpoof
    await assertFails(
      setDoc(doc(uidA, 'teams', 'tmSpoof'), {
        id: 'tmSpoof',
        teamName: 'Spoof',
        eventName: 'SIH',
        description: '',
        requiredSkills: ['React'],
        maxSize: 4,
        memberCount: 1,
        memberIds: ['uidB'],
        leaderUid: 'uidB',
        leaderName: 'B',
        leaderCollege: 'Demo',
        status: 'open',
        isPublic: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );

    // 5. Shadow/ghost field on /users/uidB
    await assertFails(
      setDoc(doc(uidB, 'users', 'uidB'), {
        uid: 'uidB',
        name: 'B',
        email: 'b@campus.edu',
        college: 'Demo',
        department: 'ECE',
        semester: '3rd',
        skills: ['Python'],
        wantsToLearn: [],
        bio: '',
        contact: '',
        isAdmin: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );

    // 6. Resource poisoning ID
    await assertFails(
      setDoc(doc(uidA, 'teams', 'tm$bad!'), {
        id: 'tm$bad!',
        teamName: 'Bad ID',
        eventName: 'SIH',
        description: '',
        requiredSkills: ['React'],
        maxSize: 4,
        memberCount: 1,
        memberIds: ['uidA'],
        leaderUid: 'uidA',
        leaderName: 'A',
        leaderCollege: 'Demo',
        status: 'open',
        isPublic: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );

    // 7. Orphaned team without leader member doc
    await assertFails(
      setDoc(doc(uidA, 'teams', 'tmOrphan'), {
        id: 'tmOrphan',
        teamName: 'Orphan',
        eventName: 'SIH',
        description: '',
        requiredSkills: ['React'],
        maxSize: 2,
        memberCount: 1,
        memberIds: ['uidA'],
        leaderUid: 'uidA',
        leaderName: 'A',
        leaderCollege: 'Demo',
        status: 'open',
        isPublic: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );

    // Valid atomic team creation (maxSize 2)
    const createBatch = writeBatch(uidA);
    createBatch.set(doc(uidA, 'teams', 'tm1'), {
      id: 'tm1',
      teamName: 'Team One',
      eventName: 'SIH',
      description: 'Building civic app',
      requiredSkills: ['React', 'Node'],
      maxSize: 2,
      memberCount: 1,
      memberIds: ['uidA'],
      leaderUid: 'uidA',
      leaderName: 'Student A',
      leaderCollege: 'Demo College',
      status: 'open',
      isPublic: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    createBatch.set(doc(uidA, 'teams', 'tm1', 'members', 'uidA'), {
      uid: 'uidA',
      name: 'Student A',
      college: 'Demo College',
      department: 'CSE',
      semester: '5th',
      skills: ['React'],
      role: 'leader',
      joinedAt: serverTimestamp(),
    });
    await assertSucceeds(createBatch.commit());

    // 8. Non-deterministic request ID
    await assertFails(
      setDoc(doc(uidB, 'joinRequests', 'randomId123'), {
        id: 'randomId123',
        teamId: 'tm1',
        teamName: 'Team One',
        eventName: 'SIH',
        leaderUid: 'uidA',
        applicantUid: 'uidB',
        applicantName: 'Student B',
        applicantCollege: 'Demo',
        applicantDepartment: 'ECE',
        applicantSemester: '3rd',
        applicantSkills: ['Node'],
        message: 'Hi',
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );

    // 9. Leader self-request
    await assertFails(
      setDoc(doc(uidA, 'joinRequests', 'tm1_uidA'), {
        id: 'tm1_uidA',
        teamId: 'tm1',
        teamName: 'Team One',
        eventName: 'SIH',
        leaderUid: 'uidA',
        applicantUid: 'uidA',
        applicantName: 'Student A',
        applicantCollege: 'Demo',
        applicantDepartment: 'CSE',
        applicantSemester: '5th',
        applicantSkills: ['React'],
        message: '',
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );

    // Valid join request from uidB
    await assertSucceeds(
      setDoc(doc(uidB, 'joinRequests', 'tm1_uidB'), {
        id: 'tm1_uidB',
        teamId: 'tm1',
        teamName: 'Team One',
        eventName: 'SIH',
        leaderUid: 'uidA',
        applicantUid: 'uidB',
        applicantName: 'Student B',
        applicantCollege: 'Demo',
        applicantDepartment: 'ECE',
        applicantSemester: '3rd',
        applicantSkills: ['Node'],
        message: 'Excited to contribute!',
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );

    // 11. Applicant self-accepting request
    await assertFails(
      updateDoc(doc(uidB, 'joinRequests', 'tm1_uidB'), {
        status: 'accepted',
        updatedAt: serverTimestamp(),
      })
    );

    // Valid atomic accept filling team to maxSize 2
    const acceptBatch = writeBatch(uidA);
    acceptBatch.update(doc(uidA, 'joinRequests', 'tm1_uidB'), {
      status: 'accepted',
      updatedAt: serverTimestamp(),
    });
    acceptBatch.update(doc(uidA, 'teams', 'tm1'), {
      memberIds: ['uidA', 'uidB'],
      memberCount: 2,
      status: 'full',
      updatedAt: serverTimestamp(),
    });
    acceptBatch.set(doc(uidA, 'teams', 'tm1', 'members', 'uidB'), {
      uid: 'uidB',
      name: 'Student B',
      college: 'Demo',
      department: 'ECE',
      semester: '3rd',
      skills: ['Node'],
      role: 'member',
      joinedAt: serverTimestamp(),
    });
    await assertSucceeds(acceptBatch.commit());

    // 10. Requesting/joining full team denied
    await assertFails(
      setDoc(doc(uidB, 'joinRequests', 'tm1_uidB'), {
        id: 'tm1_uidB',
        teamId: 'tm1',
        teamName: 'Team One',
        eventName: 'SIH',
        leaderUid: 'uidA',
        applicantUid: 'uidB',
        applicantName: 'Student B',
        applicantCollege: 'Demo',
        applicantDepartment: 'ECE',
        applicantSemester: '3rd',
        applicantSkills: ['Node'],
        message: '',
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );

    // 12. Terminal state lock (re-opening accepted request)
    await assertFails(
      updateDoc(doc(uidA, 'joinRequests', 'tm1_uidB'), {
        status: 'rejected',
        updatedAt: serverTimestamp(),
      })
    );
  } finally {
    await testEnv.cleanup();
  }
}
