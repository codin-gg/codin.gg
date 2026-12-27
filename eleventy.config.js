export default function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy('src/*.css')
  eleventyConfig.addPassthroughCopy('src/*.js')
  eleventyConfig.addPassthroughCopy('src/*.svg')
  eleventyConfig.addPassthroughCopy('src/assets')

  return {
    dir: {
      input: 'src',
      output: 'dist',
      includes: '_includes',
      data: '_data'
    },
    htmlTemplateEngine: 'njk'
  }
}
