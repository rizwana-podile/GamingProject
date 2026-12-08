/**
 * Unit Test Suite - Physics & Collision Engine Module
 * Tests RigidBody2D velocity integration, collision resolution, and SAT collision.
 */

const RigidBody2D = require('../js/engine/physics/rigid_body');
const SATCollision = require('../js/engine/physics/collision_sat');

describe('Engine Physics Subsystem', () => {
  test('RigidBody2D integrates applied forces into velocity and position', () => {
    const body = new RigidBody2D({ x: 0, y: 0, mass: 2 });
    body.applyForce(20, 0);
    body.update(0.1, 0, 0);

    expect(body.vx).toBeGreaterThan(0);
    expect(body.x).toBeGreaterThan(0);
    expect(body.forceX).toBe(0);
  });

  test('RigidBody2D static bodies ignore forces and movement updates', () => {
    const wall = new RigidBody2D({ x: 10, y: 10, isStatic: true });
    wall.applyForce(500, 500);
    wall.update(0.1, 0, 9.8);

    expect(wall.x).toBe(10);
    expect(wall.y).toBe(10);
    expect(wall.vx).toBe(0);
  });

  test('SATCollision detects circle-polygon overlap and separation', () => {
    const polygon = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
      { x: 0, y: 10 }
    ];

    const overlapping = SATCollision.checkCirclePolygon({ x: 5, y: 5, radius: 10 }, polygon);
    expect(overlapping.collided).toBe(true);
    expect(overlapping.mtv.overlap).toBeGreaterThan(0);

    const separated = SATCollision.checkCirclePolygon({ x: 30, y: 30, radius: 2 }, polygon);
    expect(separated.collided).toBe(false);
    expect(separated.mtv).toBeNull();
  });

  test('SATCollision detects polygon-polygon overlap and separation', () => {
    const boxA = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
      { x: 0, y: 10 }
    ];
    const boxB = [
      { x: 5, y: 5 },
      { x: 15, y: 5 },
      { x: 15, y: 15 },
      { x: 5, y: 15 }
    ];
    const boxC = [
      { x: 20, y: 20 },
      { x: 30, y: 20 },
      { x: 30, y: 30 },
      { x: 20, y: 30 }
    ];

    expect(SATCollision.checkPolygonPolygon(boxA, boxB).collided).toBe(true);
    expect(SATCollision.checkPolygonPolygon(boxA, boxC).collided).toBe(false);
  });
});
