import { describe, it, expect } from 'vitest';
import { adjudicateRpAction, resolveRpRuling, resolveTrapSave } from '../services/rpTrapEngine';
import type { RpCharacterSnapshot, RpDoorTarget, RpTrapTarget } from '../types/rpEngine';

const rogue: RpCharacterSnapshot = {
  id: 'char_rogue',
  name: 'Lyra Shadowstep',
  abilityModifiers: { STR: 0, DEX: 4, CON: 1, INT: 2, WIS: 1, CHA: 2 },
  proficiencies: ["Thieves' Tools", 'Sleight of Hand', 'Investigation', 'Acrobatics'],
  inventory: ["Thieves' Tools", 'Crowbar', 'Iron Cell Key', 'Flask of Oil'],
  spells: ['Mage Hand'],
};

const lockedDoor: RpDoorTarget = {
  kind: 'door',
  id: 'door_1',
  label: 'Vault Oak Door',
  doorState: 'locked',
  rpMeta: {
    lockDc: 15,
    breakDc: 18,
    keyItemName: 'Iron Cell Key',
    material: 'reinforced oak',
  },
};

const spikeTrap: RpTrapTarget = {
  kind: 'trap',
  id: 'trap_1',
  label: 'Hallway Spike Pit',
  hazardType: 'spike_pit',
  damageFormula: '2d10 piercing',
  saveDc: 14,
  saveAbility: 'dex',
  rpMeta: {
    isTrap: true,
    armed: true,
    detected: true,
    detectDc: 14,
    disarmDc: 15,
    resettable: false,
  },
};

describe('Zero-Token RP Trap & Door Engine', () => {
  it('always runs with usedTokens: false (zero API calls)', () => {
    const ruling = adjudicateRpAction({
      target: lockedDoor,
      character: rogue,
      quickAction: 'pick_lock',
    });
    expect(ruling.usedTokens).toBe(false);
    expect(ruling.resolution).toBe('require_roll');
    expect(ruling.check?.dc).toBe(15);
    expect(ruling.check?.skill).toBe("Thieves' Tools");
  });

  it('auto-unlocks door when character has matching key', () => {
    const ruling = adjudicateRpAction({
      target: lockedDoor,
      character: rogue,
      quickAction: 'unlock_with_key',
    });
    expect(ruling.resolution).toBe('auto_success');
    expect(ruling.onSuccess.some((m) => m.type === 'unlock_door')).toBe(true);
  });

  it('grants Advantage for creative crowbar leverage on a locked door', () => {
    const ruling = adjudicateRpAction({
      target: lockedDoor,
      character: rogue,
      intentText: 'I wedge my crowbar into the seam and pry the door open',
    });
    expect(ruling.check?.advantage).toBe('advantage');
    expect(ruling.creativeTag).toContain('Leverage');
  });

  it('auto-succeeds Knock spell with a loud room alert side effect', () => {
    const ruling = adjudicateRpAction({
      target: lockedDoor,
      character: rogue,
      intentText: 'I cast Knock on the vault door',
    });
    expect(ruling.resolution).toBe('auto_success');
    expect(ruling.onSuccess.some((m) => m.type === 'unlock_door')).toBe(true);
    expect(ruling.onSuccess.some((m) => m.type === 'alert_room')).toBe(true);
  });

  it('triggers and disarms a non-resettable trap safely from range with a 10-foot pole', () => {
    const ruling = adjudicateRpAction({
      target: spikeTrap,
      character: rogue,
      intentText: 'I use a 10-foot pole to trigger the trap from a safe distance',
    });
    expect(ruling.resolution).toBe('auto_success');
    expect(ruling.onSuccess.some((m) => m.type === 'disarm_trap')).toBe(true);
  });

  it('grants Advantage and -3 DC when using flour to detect a trap', () => {
    const hiddenTrap: RpTrapTarget = {
      ...spikeTrap,
      rpMeta: { ...spikeTrap.rpMeta, detected: false },
    };
    const ruling = adjudicateRpAction({
      target: hiddenTrap,
      character: rogue,
      intentText: 'I toss flour into the air to spot any tripwires',
    });
    expect(ruling.check?.advantage).toBe('advantage');
    expect(ruling.check?.dc).toBe(11); // 14 - 3
  });

  it('supports manual d20 roll and partial success when missing DC by 1-2', () => {
    const ruling = adjudicateRpAction({
      target: spikeTrap,
      character: rogue,
      quickAction: 'disarm_trap',
    });
    // Rogue DEX +4 + prof +2 = +6. Manual d20 of 8 => total 14 vs DC 15 (missed by 1 => partial!)
    const result = resolveRpRuling({
      ruling,
      character: rogue,
      manualD20: 8,
      rolledVia: 'manual',
    });
    expect(result.outcome).toBe('partial');
    expect(result.rollTotal).toBe(14);
    expect(result.rolledVia).toBe('manual');
    expect(result.appliedMutations.some((m) => m.type === 'disarm_trap')).toBe(true);
  });

  it('supports automatic in-game dice rolling', () => {
    const ruling = adjudicateRpAction({
      target: lockedDoor,
      character: rogue,
      quickAction: 'pick_lock',
    });
    const result = resolveRpRuling({
      ruling,
      character: rogue,
      rolledVia: 'auto',
    });
    expect(typeof result.rollTotal).toBe('number');
    expect(result.rolledVia).toBe('auto');
    expect(['success', 'partial', 'failure']).toContain(result.outcome);
  });

  it('does NOT grant Advantage when player negates owning a crowbar', () => {
    const ruling = adjudicateRpAction({
      target: lockedDoor,
      character: rogue,
      intentText: "I don't have a crowbar, so I just kick the door",
    });
    expect(ruling.check?.advantage).toBe('normal');
  });

  it('does NOT grant crowbar Advantage if crowbar is missing from character inventory', () => {
    const bareRogue: RpCharacterSnapshot = {
      ...rogue,
      inventory: ['Dagger'],
    };
    const ruling = adjudicateRpAction({
      target: lockedDoor,
      character: bareRogue,
      intentText: 'I wedge a crowbar into the door seam',
    });
    expect(ruling.check?.advantage).toBe('normal');
    expect(ruling.check?.reason).toContain('No crowbar/wedge found in inventory');
  });

  it('escalates DC by +2 per prior failed attempt and flags critical failure on Nat 1', () => {
    const ruling = adjudicateRpAction({
      target: lockedDoor,
      character: rogue,
      quickAction: 'pick_lock',
      priorAttempts: 2,
    });
    expect(ruling.check?.dc).toBe(19); // 15 + 4
    const res = resolveRpRuling({
      ruling,
      character: rogue,
      manualD20: 1,
      rolledVia: 'manual',
    });
    expect(res.outcome).toBe('failure');
    expect(res.criticalFailure).toBe(true);
  });

  it('resolves a triggered trap saving throw and halves damage on save', () => {
    const savedRes = resolveTrapSave({
      trapLabel: 'Hallway Spike Pit',
      character: rogue, // DEX +4
      damageFormula: '2d10',
      saveDc: 14,
      saveAbility: 'dex',
      manualD20: 12, // 12 + 4 = 16 >= 14 (Saved)
    });
    expect(savedRes.saved).toBe(true);
    expect(savedRes.finalDamage).toBe(Math.floor(savedRes.rawDamage / 2));

    const failedRes = resolveTrapSave({
      trapLabel: 'Hallway Spike Pit',
      character: rogue,
      damageFormula: '2d10',
      saveDc: 14,
      saveAbility: 'dex',
      manualD20: 3, // 3 + 4 = 7 < 14 (Failed)
    });
    expect(failedRes.saved).toBe(false);
    expect(failedRes.finalDamage).toBe(failedRes.rawDamage);
  });
});
