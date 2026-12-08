/**
 * The two builds the tests run against: the real site (holding mode, as deployed) and the
 * sample conference from tests/fixtures (conference mode, never deployed).
 */
export const HOLDING = { dist: 'dist', port: 4321, url: 'http://localhost:4321' };
export const CONFERENCE = { dist: 'dist-fixture', port: 4322, url: 'http://localhost:4322' };
