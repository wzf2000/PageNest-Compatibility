<?php
namespace PageNest\Tools;
defined('ABSPATH') || exit();
final class Host
{
    public static function init(): void
    {
        Registry::boot();
        add_filter('pagenest_tool_page', [self::class, 'toolPage'], 10, 2);
        add_action('wp_enqueue_scripts', [self::class, 'enqueuePageAssets']);
        foreach (Profile::get('shortcodes', []) as $shortcode) {
            add_shortcode(
                $shortcode,
                fn($a) => self::render(
                    is_array($a) && is_string($a['slug'] ?? null) ? $a['slug'] : '',
                ),
            );
        }
        foreach (Profile::get('blocks', []) as $block) {
            register_block_type($block, [
                'api_version' => 3,
                'attributes' => ['slug' => ['type' => 'string', 'default' => '']],
                'render_callback' => fn($a) => self::render($a['slug'] ?? ''),
            ]);
        }
    }
    /** Load styles in the head before content processors can filter shortcode HTML. */
    public static function enqueuePageAssets(): void
    {
        if (!is_singular('page')) {
            return;
        }
        try {
            $tool = self::toolPage(false, (int) get_queried_object_id());
            if (is_array($tool)) {
                self::assets($tool, false, false);
            }
        } catch (\Throwable $error) {
            // The render path retains its existing unavailable-state handling.
        }
    }
    /** Theme-neutral, permission-checked opt-in for a registered tool page. */
    public static function toolPage($value, int $id)
    {
        $tool = Registry::forPage($id);
        $post = get_post($id);
        if (
            !$tool ||
            !$post ||
            !Registry::allowed($tool) ||
            post_password_required($post) ||
            !(
                $post->post_status === 'publish' ||
                ($post->post_status === 'private' && current_user_can('read_post', $id))
            ) ||
            (Providers::needsServiceAccess($tool['render']) &&
                !Registry::serviceAllowed($tool['slug']))
        ) {
            return $value;
        }
        $shortcodes = Profile::get('shortcodes', []);
        if (
            $shortcodes &&
            preg_match_all(
                '/' . get_shortcode_regex($shortcodes) . '/s',
                $post->post_content,
                $matches,
                PREG_SET_ORDER,
            )
        ) {
            foreach ($matches as $match) {
                $attrs = shortcode_parse_atts($match[3]);
                if ($match[1] !== '[' && ($attrs['slug'] ?? '') === $tool['slug']) {
                    return $tool;
                }
            }
        }
        $pending = parse_blocks($post->post_content);
        while ($pending) {
            $block = array_pop($pending);
            if (
                in_array($block['blockName'], Profile::get('blocks', []), true) &&
                ($block['attrs']['slug'] ?? '') === $tool['slug']
            ) {
                return $tool;
            }
            array_push($pending, ...$block['innerBlocks'] ?? []);
        }
        return $value;
    }
    public static function pageAllowed(string $slug, int $id): bool
    {
        return Registry::pageAllowed($slug, $id);
    }
    public static function render(string $slug, bool $editorPreview = false): string
    {
        $tool = Registry::get($slug);
        if (
            !$tool ||
            $tool['kind'] !== 'internal' ||
            (!$editorPreview && !self::pageAllowed($slug, (int) get_the_ID()))
        ) {
            return '<p class="site-tools-unavailable">此工具尚未在本页启用。</p>';
        }
        $page = get_post($tool['binding']['post_id']);
        $pageReadable =
            $page &&
            !post_password_required($page) &&
            ($page->post_status === 'publish' ||
                ($page->post_status === 'private' &&
                    is_user_logged_in() &&
                    current_user_can('read_post', $page->ID)));
        if (
            !Registry::allowed($tool) ||
            !$pageReadable ||
            (Providers::has($tool['render']) &&
                Providers::needsServiceAccess($tool['render']) &&
                !Registry::serviceAllowed($slug))
        ) {
            if (
                is_user_logged_in() &&
                current_user_can('read') &&
                Providers::has($tool['render'])
            ) {
                return self::archive($tool, $editorPreview);
            }
            return '<p class="site-tools-unavailable">此工具已暂停使用，已有数据保留。</p>';
        }
        try {
            $links = self::assets($tool, $editorPreview);
            $content = Providers::render($tool, $editorPreview);
            $sceneAttributes = self::sceneAttributes($tool);
            $label = $tool['device_scene_label'] ?? '';
            $caption =
                $sceneAttributes && is_string($label) && trim($label) !== ''
                    ? '<p class="pagenest-tool-scene-label">' . esc_html($label) . '</p>'
                    : '';
            return $links .
                '<div class="pagenest-tool-host" data-tool-slug="' .
                esc_attr($slug) .
                '"' .
                $sceneAttributes .
                '>' .
                $caption .
                $content .
                '</div>';
        } catch (\Throwable $e) {
            error_log('site-tools render failed');
            return '<p class="site-tools-unavailable">工具暂时不可用，请稍后重试。</p>';
        }
    }
    private static function sceneAttributes(array $tool): string
    {
        $scene = $tool['device_scene'] ?? '';
        if (!in_array($scene, ['mobile', 'desktop', 'both'], true)) {
            return '';
        }
        $attributes = ' data-tool-scene="' . esc_attr($scene) . '"';
        $layout = $tool['device_layout'] ?? '';
        if (is_string($layout) && preg_match('/^[a-z][a-z0-9-]{0,47}$/D', $layout)) {
            $attributes .= ' data-tool-layout="' . esc_attr($layout) . '"';
        }
        return $attributes;
    }
    private static function assets(array $tool, bool $preview, bool $printStyles = true): string
    {
        $styles = [];
        $scripts = [];
        foreach (Providers::legacyStyles($tool) as $file) {
            $handle = 'site-tools-legacy-' . substr(hash('sha256', $file), 0, 12);
            wp_enqueue_style($handle, home_url($file), [], null);
            $styles[] = $handle;
        }
        foreach (Providers::assets($tool) as $file) {
            $handle =
                'site-tools-' . Providers::identity($tool['render']) . '-' . sanitize_key($file);
            $url = Assets::url($file, $tool['render']);
            if (str_ends_with($file, '.js')) {
                if (!$preview) {
                    wp_enqueue_script($handle, $url, $scripts, VERSION, true);
                    $scripts[] = $handle;
                }
            } else {
                wp_enqueue_style($handle, $url, [], VERSION);
                $styles[] = $handle;
            }
        }
        if (self::sceneAttributes($tool) !== '') {
            $manifest = require dirname(__DIR__, 2) . '/assets/manifest.php';
            $handle = 'pagenest-tool-scenes';
            wp_enqueue_style(
                $handle,
                plugins_url(
                    'assets/' . $manifest['tool_scenes_css'],
                    dirname(__DIR__, 2) . '/pagenest-compatibility.php',
                ),
                $styles,
                null,
            );
            $styles[] = $handle;
        }
        if (!$styles || !$printStyles) {
            return '';
        }
        ob_start();
        wp_print_styles($styles);
        return ob_get_clean();
    }
    private static function archive(array $tool, bool $preview): string
    {
        if (
            !current_user_can('read_post', $tool['binding']['post_id']) ||
            post_password_required(get_post($tool['binding']['post_id']))
        ) {
            return '<p class="site-tools-unavailable">请先解锁本页，或使用个人数据取回入口。</p>';
        }
        try {
            return self::assets($tool, $preview) . Providers::archive($tool);
        } catch (\Throwable $e) {
            return '<p class="site-tools-unavailable">个人数据取回入口暂不可用，请稍后重试。</p>';
        }
    }
}
