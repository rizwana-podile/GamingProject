/**
 * Unit Test Suite - Engine Math Module
 * Tests Vector2, Vector3, Matrix4, and Quaternion math operations.
 */

const Vector2 = require('../js/engine/math/vector2');
const Vector3 = require('../js/engine/math/vector3');
const Matrix4 = require('../js/engine/math/matrix4');
const Quaternion = require('../js/engine/math/quaternion');

describe('Engine Math Subsystem', () => {
  test('Vector2 supports addition, dot product, and magnitude', () => {
    const v1 = new Vector2(3, 4);
    const v2 = new Vector2(1, 2);
    const sum = v1.add(v2);

    expect(sum.x).toBe(4);
    expect(sum.y).toBe(6);
    expect(v1.dot(v2)).toBe(11);
    expect(v1.magnitude()).toBe(5);
  });

  test('Vector3 supports cross product and Euclidean distance', () => {
    const v3a = new Vector3(1, 0, 0);
    const v3b = new Vector3(0, 1, 0);
    const cross = v3a.cross(v3b);

    expect(cross.x).toBe(0);
    expect(cross.y).toBe(0);
    expect(cross.z).toBe(1);
    expect(Vector3.distance(v3a, v3b)).toBeCloseTo(Math.SQRT2, 10);
  });

  test('Matrix4 supports identity and scaling multiplication', () => {
    const m1 = new Matrix4().identity();
    const m2 = Matrix4.scaling(2, 3, 4);
    const m3 = m1.multiply(m2);

    expect(m3.elements[0]).toBe(2);
    expect(m3.elements[5]).toBe(3);
    expect(m3.elements[10]).toBe(4);
    expect(m3.elements[15]).toBe(1);
  });

  test('Quaternion identity has unit magnitude', () => {
    const q1 = Quaternion.identity();

    expect(q1.w).toBe(1);
    expect(q1.x).toBe(0);
    expect(q1.y).toBe(0);
    expect(q1.z).toBe(0);
    expect(q1.magnitude()).toBe(1);
  });
});
