import 'package:flutter/foundation.dart';
import 'package:flutter/scheduler.dart';

class FrameTimingMonitor {
  static const double _frameBudgetMs = 16.67;
  static bool _started = false;
  static int _frameCount = 0;
  static int _jankyFrames = 0;
  static int _reportEveryFrames = 120;

  static final TimingsCallback _callback = _onTimings;

  static void start({int reportEveryFrames = 120}) {
    if (_started) return;
    _started = true;
    _reportEveryFrames = reportEveryFrames <= 0 ? 120 : reportEveryFrames;
    SchedulerBinding.instance.addTimingsCallback(_callback);
    debugPrint('[perf][flutter] FrameTimingMonitor started');
  }

  static void stop() {
    if (!_started) return;
    SchedulerBinding.instance.removeTimingsCallback(_callback);
    _started = false;
    debugPrint('[perf][flutter] FrameTimingMonitor stopped');
  }

  static void _onTimings(List<FrameTiming> timings) {
    if (!_started) return;

    for (final timing in timings) {
      final buildMs = timing.buildDuration.inMicroseconds / 1000.0;
      final rasterMs = timing.rasterDuration.inMicroseconds / 1000.0;
      _frameCount += 1;

      if (buildMs > _frameBudgetMs || rasterMs > _frameBudgetMs) {
        _jankyFrames += 1;
        debugPrint(
          '[perf][flutter][jank] frame=$_frameCount build=${buildMs.toStringAsFixed(2)}ms '
          'raster=${rasterMs.toStringAsFixed(2)}ms',
        );
      }

      if (_frameCount % _reportEveryFrames == 0) {
        final jankRate = (_jankyFrames / _frameCount) * 100;
        debugPrint(
          '[perf][flutter][summary] frames=$_frameCount janky=$_jankyFrames '
          'jankRate=${jankRate.toStringAsFixed(2)}%',
        );
      }
    }
  }
}
