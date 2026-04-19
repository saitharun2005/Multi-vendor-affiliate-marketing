import 'package:flutter/material.dart';

/// M3 icon button â€” all variants have a square rounded-corner background.
/// Standard â†’ surfaceContainerHighest bg (dark surface in dark theme)
/// Tonal     â†’ secondaryContainer bg
/// Filled    â†’ primary bg
class AppIconButton extends StatelessWidget {
  final IconData icon;
  final VoidCallback? onPressed;
  final String? tooltip;
  final Color? iconColor;
  final Color? backgroundColor;
  final Color? borderColor;
  final double size;
  final double buttonSize;
  final _Style _style;

  const AppIconButton({
    super.key,
    required this.icon,
    this.onPressed,
    this.tooltip,
    this.iconColor,
    this.backgroundColor,
    this.borderColor,
    this.size = 20,
    this.buttonSize = 42,
  }) : _style = _Style.standard;

  const AppIconButton.filled({
    super.key,
    required this.icon,
    this.onPressed,
    this.tooltip,
    this.iconColor,
    this.backgroundColor,
    this.borderColor,
    this.size = 20,
    this.buttonSize = 42,
  }) : _style = _Style.filled;

  const AppIconButton.tonal({
    super.key,
    required this.icon,
    this.onPressed,
    this.tooltip,
    this.iconColor,
    this.backgroundColor,
    this.borderColor,
    this.size = 20,
    this.buttonSize = 42,
  }) : _style = _Style.tonal;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;

    // Squircle shape used by all variants
    const shape = RoundedRectangleBorder(
      borderRadius: BorderRadius.all(Radius.circular(10)),
    );

    switch (_style) {
      case _Style.filled:
        return IconButton.filled(
          icon: Icon(icon, size: size),
          onPressed: onPressed,
          tooltip: tooltip,
          visualDensity: VisualDensity.compact,
          style: IconButton.styleFrom(
            fixedSize: Size.square(buttonSize),
            backgroundColor: backgroundColor ?? scheme.primary,
            foregroundColor: iconColor ?? scheme.onPrimary,
            side: borderColor != null ? BorderSide(color: borderColor!) : null,
            shape: shape,
          ),
        );
      case _Style.tonal:
        return IconButton.filledTonal(
          icon: Icon(icon, size: size),
          onPressed: onPressed,
          tooltip: tooltip,
          visualDensity: VisualDensity.compact,
          style: IconButton.styleFrom(
            fixedSize: Size.square(buttonSize),
            backgroundColor: backgroundColor ?? const Color(0xFF1C2A46),
            foregroundColor: iconColor ?? Colors.white,
            side: BorderSide(color: borderColor ?? const Color(0xFF2D4672)),
            shape: shape,
          ),
        );
      case _Style.standard:
        return IconButton(
          icon: Icon(icon, size: size),
          onPressed: onPressed,
          tooltip: tooltip,
          visualDensity: VisualDensity.compact,
          style: IconButton.styleFrom(
            fixedSize: Size.square(buttonSize),
            backgroundColor: backgroundColor ?? const Color(0xFF1C2A46),
            foregroundColor: iconColor ?? Colors.white,
            highlightColor: scheme.primary.withValues(alpha: 0.15),
            side: BorderSide(color: borderColor ?? const Color(0xFF2D4672)),
            shape: shape,
          ),
        );
    }
  }
}

enum _Style { standard, filled, tonal }
