/**
 * Unit Test Suite - Entity Component System (ECS) Module
 * Tests EntityManager entity creation, component registration, bitmask queries, and destruction.
 */

const EntityManager = require('../js/engine/ecs/entity_manager');

describe('EntityManager', () => {
  let em;

  beforeEach(() => {
    em = new EntityManager(100);
    em.registerComponent('Transform', 0);
    em.registerComponent('Velocity', 1);
    em.registerComponent('Health', 2);
  });

  test('creates entities and queries matching component bitmasks', () => {
    const e1 = em.createEntity();
    em.addComponent(e1, 'Transform', { x: 10, y: 20 });
    em.addComponent(e1, 'Velocity', { vx: 1, vy: 2 });

    const e2 = em.createEntity();
    em.addComponent(e2, 'Transform', { x: 30, y: 40 });

    const movingEntities = em.queryEntities('Transform', 'Velocity');
    expect(movingEntities).toEqual([e1]);

    const positionedEntities = em.queryEntities('Transform');
    expect(positionedEntities).toEqual([e1, e2]);
  });

  test('retrieves, removes, and destroys entity components cleanly', () => {
    const e1 = em.createEntity();
    em.addComponent(e1, 'Transform', { x: 5, y: 15 });

    expect(em.hasComponent(e1, 'Transform')).toBe(true);
    expect(em.getComponent(e1, 'Transform')).toEqual({ x: 5, y: 15 });

    em.removeComponent(e1, 'Transform');
    expect(em.hasComponent(e1, 'Transform')).toBe(false);
    expect(em.getComponent(e1, 'Transform')).toBeUndefined();

    em.addComponent(e1, 'Health', { hp: 100 });
    em.destroyEntity(e1);
    expect(em.hasComponent(e1, 'Health')).toBe(false);
    expect(em.queryEntities('Health')).toEqual([]);
  });

  test('recycles destroyed entity IDs and throws on unregistered components', () => {
    const e1 = em.createEntity();
    em.destroyEntity(e1);
    const recycled = em.createEntity();

    expect(recycled).toBe(e1);
    expect(() => em.addComponent(recycled, 'Unknown', {})).toThrow(
      "[EntityManager] Component 'Unknown' not registered"
    );
  });
});
