class_name RewardBurst
extends CanvasLayer


func _ready() -> void:
	layer = 30


func play(world_from: Vector2, amount: int, headline := "TREASURE FOUND", extra := "") -> void:
	if extra == "":
		extra = "+%s COINS    +1 GOLDEN KEY    +1 MAP FRAGMENT" % amount
	var from := get_viewport().get_canvas_transform() * world_from
	_burst(from, amount, headline, extra)


func play_ui(amount: int, headline := "CASE CLOSED") -> void:
	var vs := get_viewport().get_visible_rect().size
	_burst(Vector2(vs.x * 0.5, vs.y * 0.55), amount, headline, "+%s COINS" % amount)


func _burst(from: Vector2, amount: int, headline: String, extra: String) -> void:
	Sfx.chest()
	for i in 16:
		var coin := ColorRect.new()
		coin.color = Color(1.0, 0.82, 0.28)
		coin.size = Vector2(14, 14)
		coin.position = from
		add_child(coin)
		var mid := from + Vector2(randf_range(-110, 110), randf_range(-160, -40))
		var tw := create_tween()
		tw.tween_property(coin, "position", mid, 0.28 + i * 0.03).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
		tw.tween_property(coin, "position", Vector2(86, 36), 0.5).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_IN)
		tw.tween_callback(coin.queue_free)
		if i == 0:
			tw.tween_callback(func() -> void:
				Sfx.coin()
				Wallet.earn(amount, "case_closed")
			)
	var banner := Label.new()
	banner.text = headline
	banner.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	banner.add_theme_font_size_override("font_size", 36)
	banner.add_theme_color_override("font_color", Color(1.0, 0.88, 0.45))
	banner.add_theme_color_override("font_shadow_color", Color(0.04, 0.06, 0.08, 0.85))
	var vs := get_viewport().get_visible_rect().size
	banner.position = Vector2(0, vs.y * 0.22)
	banner.size = Vector2(vs.x, 48)
	banner.modulate.a = 0.0
	add_child(banner)
	var extra_label := Label.new()
	extra_label.text = extra if extra != "" else "+%s COINS" % amount
	extra_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	extra_label.add_theme_font_size_override("font_size", 18)
	extra_label.add_theme_color_override("font_color", Color.WHITE)
	extra_label.position = Vector2(0, vs.y * 0.22 + 48)
	extra_label.size = Vector2(vs.x, 32)
	extra_label.modulate.a = 0.0
	add_child(extra_label)
	var twb := create_tween()
	twb.tween_property(banner, "modulate:a", 1.0, 0.25)
	twb.parallel().tween_property(extra_label, "modulate:a", 1.0, 0.3)
	twb.tween_interval(2.2)
	twb.tween_property(banner, "modulate:a", 0.0, 0.5)
	twb.parallel().tween_property(extra_label, "modulate:a", 0.0, 0.5)
	twb.tween_callback(banner.queue_free)
	twb.tween_callback(extra_label.queue_free)
