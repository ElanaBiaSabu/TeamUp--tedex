import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type {
  CloudJoinRequest,
  CloudTeam,
  CloudTeamMember,
  CloudUserProfile,
} from '../types';

function clampString(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

function clampStringList(items: string[], maxItems: number, maxLen = 60): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of items) {
    const trimmed = raw.trim().slice(0, maxLen);
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
    if (out.length >= maxItems) break;
  }
  return out;
}

export function generateTeamId(): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `tm_${Date.now().toString(36)}_${rand}`;
}

export async function fetchUserProfile(
  uid: string
): Promise<CloudUserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return snap.data() as CloudUserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserProfile(input: {
  uid: string;
  name: string;
  email: string;
  college: string;
  department: string;
  semester: string;
  skills: string[];
  wantsToLearn?: string[];
  bio?: string;
  contact?: string;
  isNew: boolean;
}): Promise<CloudUserProfile> {
  const path = `users/${input.uid}`;
  const cleanName = clampString(input.name, 80);
  const cleanEmail = clampString(input.email, 120);
  const cleanCollege = clampString(input.college, 120);
  const cleanDepartment = clampString(input.department, 80);
  const cleanSemester = clampString(input.semester, 40);
  const cleanSkills = clampStringList(input.skills, 25);
  const cleanLearn = clampStringList(input.wantsToLearn ?? [], 20);
  const cleanBio = clampString(input.bio ?? '', 400);
  const cleanContact = clampString(input.contact ?? '', 120);

  if (!cleanName || !cleanCollege || !cleanDepartment || !cleanSemester) {
    throw new Error('Please fill in your name, college, department, and semester.');
  }

  try {
    const ref = doc(db, 'users', input.uid);
    if (input.isNew) {
      const payload = {
        uid: input.uid,
        name: cleanName,
        email: cleanEmail,
        college: cleanCollege,
        department: cleanDepartment,
        semester: cleanSemester,
        skills: cleanSkills,
        wantsToLearn: cleanLearn,
        bio: cleanBio,
        contact: cleanContact,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(ref, payload);
      return {
        ...payload,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    }

    await updateDoc(ref, {
      name: cleanName,
      college: cleanCollege,
      department: cleanDepartment,
      semester: cleanSemester,
      skills: cleanSkills,
      wantsToLearn: cleanLearn,
      bio: cleanBio,
      contact: cleanContact,
      updatedAt: serverTimestamp(),
    });

    return {
      uid: input.uid,
      name: cleanName,
      email: cleanEmail,
      college: cleanCollege,
      department: cleanDepartment,
      semester: cleanSemester,
      skills: cleanSkills,
      wantsToLearn: cleanLearn,
      bio: cleanBio,
      contact: cleanContact,
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createCloudTeam(input: {
  leader: CloudUserProfile;
  teamName: string;
  eventName: string;
  description: string;
  requiredSkills: string[];
  maxSize: number;
}): Promise<CloudTeam> {
  const teamId = generateTeamId();
  const path = `teams/${teamId}`;
  const cleanTeamName = clampString(input.teamName, 80);
  const cleanEventName = clampString(input.eventName, 80);
  const cleanDescription = clampString(input.description, 500);
  const cleanSkills = clampStringList(input.requiredSkills, 15);
  const safeMaxSize = Math.min(10, Math.max(2, Math.floor(input.maxSize)));

  if (!cleanTeamName || !cleanEventName) {
    throw new Error('Please enter both a team name and an event name.');
  }
  if (cleanSkills.length === 0) {
    throw new Error('Please add at least one required skill.');
  }

  try {
    const batch = writeBatch(db);
    const teamRef = doc(db, 'teams', teamId);
    const leaderMemberRef = doc(db, 'teams', teamId, 'members', input.leader.uid);

    const teamData = {
      id: teamId,
      teamName: cleanTeamName,
      eventName: cleanEventName,
      description: cleanDescription,
      requiredSkills: cleanSkills,
      maxSize: safeMaxSize,
      memberCount: 1,
      memberIds: [input.leader.uid],
      leaderUid: input.leader.uid,
      leaderName: clampString(input.leader.name, 80),
      leaderCollege: clampString(input.leader.college, 120),
      status: 'open' as const,
      isPublic: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const memberData = {
      uid: input.leader.uid,
      name: clampString(input.leader.name, 80),
      college: clampString(input.leader.college, 120),
      department: clampString(input.leader.department, 80),
      semester: clampString(input.leader.semester, 40),
      skills: clampStringList(input.leader.skills, 25),
      role: 'leader' as const,
      joinedAt: serverTimestamp(),
    };

    batch.set(teamRef, teamData);
    batch.set(leaderMemberRef, memberData);
    await batch.commit();

    return {
      ...teamData,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCloudTeamDetails(
  team: CloudTeam,
  updates: {
    teamName: string;
    eventName: string;
    description: string;
    requiredSkills: string[];
    maxSize: number;
  }
): Promise<CloudTeam> {
  const path = `teams/${team.id}`;
  const safeMax = Math.min(10, Math.max(team.memberCount, Math.floor(updates.maxSize)));
  const cleanSkills = clampStringList(updates.requiredSkills, 15);
  const nextStatus: 'open' | 'full' = team.memberCount >= safeMax ? 'full' : 'open';

  if (!updates.teamName.trim() || !updates.eventName.trim()) {
    throw new Error('Team name and event name are required.');
  }
  if (cleanSkills.length === 0) {
    throw new Error('Please keep at least one required skill.');
  }

  try {
    await updateDoc(doc(db, 'teams', team.id), {
      teamName: clampString(updates.teamName, 80),
      eventName: clampString(updates.eventName, 80),
      description: clampString(updates.description, 500),
      requiredSkills: cleanSkills,
      maxSize: safeMax,
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
    return {
      ...team,
      teamName: clampString(updates.teamName, 80),
      eventName: clampString(updates.eventName, 80),
      description: clampString(updates.description, 500),
      requiredSkills: cleanSkills,
      maxSize: safeMax,
      status: nextStatus,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCloudTeam(teamId: string): Promise<void> {
  const path = `teams/${teamId}`;
  try {
    await deleteDoc(doc(db, 'teams', teamId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function isValidPublicTeamDoc(data: Partial<CloudTeam>): data is CloudTeam {
  return (
    data.isPublic === true &&
    typeof data.id === 'string' &&
    data.id.trim().length > 0 &&
    typeof data.teamName === 'string' &&
    data.teamName.trim().length > 0 &&
    typeof data.eventName === 'string' &&
    data.eventName.trim().length > 0 &&
    Array.isArray(data.requiredSkills) &&
    data.requiredSkills.length > 0 &&
    typeof data.maxSize === 'number' &&
    data.maxSize >= 2 &&
    data.maxSize <= 10 &&
    typeof data.memberCount === 'number' &&
    data.memberCount >= 1 &&
    data.memberCount <= data.maxSize &&
    Array.isArray(data.memberIds) &&
    (data.status === 'open' || data.status === 'full')
  );
}

export async function fetchPublicTeams(maxCount = 50): Promise<CloudTeam[]> {
  const path = 'teams';
  try {
    const q = query(
      collection(db, path),
      where('isPublic', '==', true),
      limit(maxCount)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const raw = d.data() as Partial<CloudTeam>;
        return {
          ...raw,
          id: typeof raw.id === 'string' && raw.id.trim() ? raw.id : d.id,
        };
      })
      .filter(isValidPublicTeamDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchMyTeams(uid: string): Promise<CloudTeam[]> {
  const path = 'teams';
  try {
    const q = query(
      collection(db, path),
      where('memberIds', 'array-contains', uid),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const raw = d.data() as CloudTeam;
        return {
          ...raw,
          id: typeof raw.id === 'string' && raw.id.trim() ? raw.id : d.id,
        };
      })
      .filter(
        (team) => Array.isArray(team.memberIds) && team.memberIds.includes(uid)
      );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchTeamMembers(
  teamId: string
): Promise<CloudTeamMember[]> {
  const path = `teams/${teamId}/members`;
  try {
    const q = query(collection(db, 'teams', teamId, 'members'), limit(15));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as CloudTeamMember)
      .sort((a, b) => (a.role === 'leader' ? -1 : b.role === 'leader' ? 1 : a.name.localeCompare(b.name)));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function submitJoinRequest(input: {
  team: CloudTeam;
  applicant: CloudUserProfile;
  message: string;
}): Promise<CloudJoinRequest> {
  const requestId = `${input.team.id}_${input.applicant.uid}`;
  const path = `joinRequests/${requestId}`;

  if (input.team.leaderUid === input.applicant.uid) {
    throw new Error('You cannot request to join your own team.');
  }
  if (input.team.memberIds.includes(input.applicant.uid)) {
    throw new Error('You are already a member of this team.');
  }
  if (input.team.memberCount >= input.team.maxSize || input.team.status === 'full') {
    throw new Error('This team is already full.');
  }

  try {
    const reqRef = doc(db, 'joinRequests', requestId);
    const payload = {
      id: requestId,
      teamId: input.team.id,
      teamName: clampString(input.team.teamName, 80),
      eventName: clampString(input.team.eventName, 80),
      leaderUid: input.team.leaderUid,
      applicantUid: input.applicant.uid,
      applicantName: clampString(input.applicant.name, 80),
      applicantCollege: clampString(input.applicant.college, 120),
      applicantDepartment: clampString(input.applicant.department, 80),
      applicantSemester: clampString(input.applicant.semester, 40),
      applicantSkills: clampStringList(input.applicant.skills, 25),
      message: clampString(input.message, 300),
      status: 'pending' as const,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    // Call setDoc directly: firestore.rules enforces create-only for applicants,
    // so non-existent docs don't hit a permission-denied on pre-flight getDoc.
    await setDoc(reqRef, payload);

    return {
      ...payload,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    // Check if the write was rejected because a request for this team already exists
    try {
      const existingSnap = await getDoc(doc(db, 'joinRequests', requestId));
      if (existingSnap.exists()) {
        const existingData = existingSnap.data() as CloudJoinRequest;
        throw new Error(
          `You already have a ${existingData.status} request for this team.`
        );
      }
    } catch (lookupError) {
      if (
        lookupError instanceof Error &&
        lookupError.message.includes('already have a')
      ) {
        throw lookupError;
      }
    }
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchSentJoinRequests(
  uid: string
): Promise<CloudJoinRequest[]> {
  const path = 'joinRequests';
  try {
    const q = query(
      collection(db, path),
      where('applicantUid', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as CloudJoinRequest);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchIncomingJoinRequests(
  leaderUid: string
): Promise<CloudJoinRequest[]> {
  const path = 'joinRequests';
  try {
    const q = query(
      collection(db, path),
      where('leaderUid', '==', leaderUid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as CloudJoinRequest);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function acceptJoinRequest(
  request: CloudJoinRequest
): Promise<void> {
  const path = `joinRequests/${request.id}`;
  try {
    await runTransaction(db, async (tx) => {
      const teamRef = doc(db, 'teams', request.teamId);
      const reqRef = doc(db, 'joinRequests', request.id);
      const memberRef = doc(
        db,
        'teams',
        request.teamId,
        'members',
        request.applicantUid
      );

      const [teamSnap, reqSnap] = await Promise.all([
        tx.get(teamRef),
        tx.get(reqRef),
      ]);

      if (!teamSnap.exists()) {
        throw new Error('This team no longer exists.');
      }
      if (!reqSnap.exists()) {
        throw new Error('This join request no longer exists.');
      }

      const teamData = teamSnap.data() as CloudTeam;
      const reqData = reqSnap.data() as CloudJoinRequest;

      if (reqData.status !== 'pending') {
        throw new Error(`This request has already been ${reqData.status}.`);
      }
      if (teamData.memberIds.includes(reqData.applicantUid)) {
        throw new Error('This student is already a member of the team.');
      }
      if (teamData.memberCount >= teamData.maxSize) {
        throw new Error('Cannot accept: this team has reached its maximum size.');
      }

      const nextCount = teamData.memberCount + 1;
      const nextStatus: 'open' | 'full' =
        nextCount >= teamData.maxSize ? 'full' : 'open';

      tx.update(reqRef, {
        status: 'accepted',
        updatedAt: serverTimestamp(),
      });

      tx.update(teamRef, {
        memberIds: [...teamData.memberIds, reqData.applicantUid],
        memberCount: nextCount,
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });

      tx.set(memberRef, {
        uid: reqData.applicantUid,
        name: clampString(reqData.applicantName, 80),
        college: clampString(reqData.applicantCollege, 120),
        department: clampString(reqData.applicantDepartment, 80),
        semester: clampString(reqData.applicantSemester, 40),
        skills: clampStringList(reqData.applicantSkills, 25),
        role: 'member',
        joinedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes('no longer exists') ||
        error.message.includes('already been') ||
        error.message.includes('already a member') ||
        error.message.includes('maximum size'))
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function rejectJoinRequest(requestId: string): Promise<void> {
  const path = `joinRequests/${requestId}`;
  try {
    await updateDoc(doc(db, 'joinRequests', requestId), {
      status: 'rejected',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function withdrawJoinRequest(requestId: string): Promise<void> {
  const path = `joinRequests/${requestId}`;
  try {
    await deleteDoc(doc(db, 'joinRequests', requestId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
