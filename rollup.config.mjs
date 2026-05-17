import typescript from '@rollup/plugin-typescript'
import resolve from '@rollup/plugin-node-resolve'
import commonjs from '@rollup/plugin-commonjs'

export default {
  input: 'src/index.ts',
  output: [
    {
      file: 'dist/vue-intercept-plugin.cjs.js',
      format: 'cjs',
      exports: 'named',
    },
    {
      file: 'dist/vue-intercept-plugin.esm.js',
      format: 'esm',
    },
  ],
  plugins: [
    typescript({
      tsconfig: './tsconfig.build.json',
      declaration: true,
      declarationDir: 'dist',
    }),
    resolve(),
    commonjs(),
  ],
}