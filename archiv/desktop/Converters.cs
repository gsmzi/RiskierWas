using System;
using System.Collections.Generic;
using System.Globalization;
using Avalonia.Data.Converters;
using Avalonia.Media;

namespace RiskierWas
{
    public class CorrectToTextConverter : IValueConverter
    {
        public object? Convert(object? value, Type targetType, object? parameter, CultureInfo culture)
            => value is bool b && b ? "Richtig" : "Falsch";

        public object? ConvertBack(object? value, Type targetType, object? parameter, CultureInfo culture)
            => throw new NotImplementedException();
    }

    public class CorrectToSymbolConverter : IValueConverter
    {
        public object? Convert(object? value, Type targetType, object? parameter, CultureInfo culture)
            => value is bool b && b ? "✓" : "✗";

        public object? ConvertBack(object? value, Type targetType, object? parameter, CultureInfo culture)
            => throw new NotImplementedException();
    }

    public class ReferenceEqualsConverter : IValueConverter
    {
        public object? Convert(object? value, Type targetType, object? parameter, CultureInfo culture)
            => ReferenceEquals(value, parameter);

        public object? ConvertBack(object? value, Type targetType, object? parameter, CultureInfo culture)
            => throw new NotImplementedException();
    }

    public class CorrectToBrushConverter : IValueConverter
    {
        public object? Convert(object? value, Type targetType, object? parameter, CultureInfo culture)
        {
            if (value is bool b)
            {
                return b
                    ? new SolidColorBrush(Color.Parse("#144B2F"))
                    : new SolidColorBrush(Color.Parse("#4B1E1E"));
            }

            return Brushes.Transparent;
        }

        public object? ConvertBack(object? value, Type targetType, object? parameter, CultureInfo culture)
            => throw new NotImplementedException();
    }

    public class FontScaleConverter : IValueConverter
    {
        public object? Convert(object? value, Type targetType, object? parameter, CultureInfo culture)
        {
            double scale = value is double d ? d : 1.0;
            double baseSize = 14.0;

            if (parameter != null)
            {
                var parameterString = parameter.ToString();
                if (!string.IsNullOrWhiteSpace(parameterString))
                {
                    if (!double.TryParse(parameterString, NumberStyles.Float, CultureInfo.InvariantCulture, out baseSize))
                    {
                        double.TryParse(parameterString, NumberStyles.Float, culture, out baseSize);
                    }
                }
            }

            return baseSize * scale;
        }

        public object? ConvertBack(object? value, Type targetType, object? parameter, CultureInfo culture)
            => throw new NotImplementedException();
    }

    /// <summary>
    /// Gibt true zurück, wenn values[0] und values[1] dasselbe Objekt sind (Referenzgleichheit).
    /// </summary>
    public class ReferenceEqualsMultiConverter : IMultiValueConverter
    {
        public object? Convert(IList<object?> values, Type targetType, object? parameter, CultureInfo culture)
            => values is { Count: >= 2 } && ReferenceEquals(values[0], values[1]);

        public object? ConvertBack(object? value, Type[] targetTypes, object? parameter, CultureInfo culture)
            => throw new NotImplementedException();
    }
}
