const { getJestProjectsAsync } = require('@nx/jest');

module.exports = async () => {
  const projects = await getJestProjectsAsync();

  return {
    projects: projects.filter((projectPath) => {
      const normalizedPath = projectPath.replace(/\\/g, '/');

      if (normalizedPath.includes('/apps/api-e2e/')) {
        return false;
      }

      return (
        normalizedPath.includes('/apps/api/') ||
        normalizedPath.includes('/libs/api/') ||
        normalizedPath.includes('/libs/shared/env/')
      );
    }),
  };
};
